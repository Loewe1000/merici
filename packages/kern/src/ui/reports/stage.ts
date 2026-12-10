// Bearbeitungsstand einer Rückmeldung für die Oberfläche (Postfach). Die Daten und die Server-Schnittstelle bleiben, wie sie
// sind: interner Stand (status) und Stand für die meldende Person (reporterStatus) sind getrennt. Hier wird daraus EIN Stand
// für die Lehrkraft abgeleitet; der Stand der meldenden Person steht nur lesend daneben.
import type { FeedbackCategory, Report, ReportKind, ReportMessage } from "@app/src/shared/api-types";
import { FEEDBACK_LABEL } from "../FeedbackDialog";
import { ART_LABEL, findingOf } from "./labels";

/**
 * - passt-nicht: erledigt gesetzt, die Person hat getestet und antwortet „Passt noch nicht“ (die Meldung ist wieder offen)
 * - neu: noch nichts passiert; arbeit: geantwortet oder Zwischenstand; wartet: erledigt, die Person soll noch testen
 * - erledigt / nichts: abgeschlossen (mit Änderung / ohne Änderung)
 */
export type Stage = "passt-nicht" | "neu" | "arbeit" | "wartet" | "erledigt" | "nichts";

/** Gruppen der Liste: „nichts“ steht bei „erledigt“ */
export type Group = "passt-nicht" | "neu" | "arbeit" | "wartet" | "erledigt";
export const GROUP_ORDER: readonly Group[] = ["passt-nicht", "neu", "arbeit", "wartet", "erledigt"];
export const groupOf = (stage: Stage): Group => (stage === "nichts" ? "erledigt" : stage);

/** Die letzte Antwort der meldenden Person auf „Passt es jetzt?“ */
export function lastConfirm(report: Report): ReportMessage | undefined {
  return [...(report.messages ?? [])].reverse().find((message) => message.kind === "confirm");
}

export function stageOf(report: Report): Stage {
  if (report.kind === "suggestion") {
    return report.status === "geplant" ? "arbeit" : report.status === "umgesetzt" ? "erledigt" : report.status === "abgelehnt" ? "nichts" : "neu";
  }
  if (report.status !== "neu") {
    if (report.reporterStatus === "nicht_geaendert") return "nichts";
    return report.retestPending ? "wartet" : "erledigt";
  }
  if (report.messages?.at(-1)?.kind === "confirm" && report.messages.at(-1)?.ok === false) return "passt-nicht";
  return report.reporterStatus === "in_bearbeitung" ? "arbeit" : "neu";
}

export const isClosed = (stage: Stage): boolean => stage === "wartet" || stage === "erledigt" || stage === "nichts";

export type Tone = "offen" | "arbeit" | "wartet" | "erledigt" | "nichts";

/** Marke des Bearbeitungsstands: Offen · In Arbeit · Wartet auf das Kind · Erledigt · Unverändert (Vorschläge: Offen · Geplant · Umgesetzt · Abgelehnt) */
export function pillOf(report: Report): { tone: Tone; label: string } {
  const stage = stageOf(report);
  const suggestion = report.kind === "suggestion";
  switch (stage) {
    case "arbeit": return { tone: "arbeit", label: suggestion ? "Geplant" : "In Arbeit" };
    case "wartet": return { tone: "wartet", label: "Wartet auf das Kind" };
    case "erledigt": return { tone: "erledigt", label: suggestion ? "Umgesetzt" : "Erledigt" };
    case "nichts": return { tone: "nichts", label: suggestion ? "Abgelehnt" : "Unverändert" };
    case "passt-nicht": return { tone: "offen", label: "Wieder offen" };
    default: return { tone: "offen", label: "Offen" };
  }
}

/** Gruppenüberschrift und kurzer Satz dazu (du = die Lehrkraft, die bearbeitet) */
export function groupInfo(group: Group, kind: ReportKind): { title: string; text: string } {
  const suggestion = kind === "suggestion";
  switch (group) {
    case "passt-nicht": return { title: "Wieder offen", text: "Getestet, es passt noch nicht. Du bist wieder dran." };
    case "neu": return { title: "Offen", text: "Noch nicht bearbeitet. Du bist dran." };
    case "arbeit": return suggestion ? { title: "Geplant", text: "Zugesagt, noch nicht umgesetzt." } : { title: "In Arbeit", text: "Du hast geantwortet oder einen Zwischenstand gesetzt." };
    case "wartet": return { title: "Wartet auf das Kind", text: "Erledigt, das Kind soll noch einmal testen." };
    case "erledigt": return suggestion ? { title: "Abgeschlossen", text: "Umgesetzt oder abgelehnt." } : { title: "Erledigt", text: "Abgeschlossen, auch ohne Änderung." };
  }
}

/** Name der meldenden Person für Sätze („Lina K.“); ohne Namen „das Kind“ bzw. „die Lehrkraft“ (am Satzanfang groß) */
export function reporterName(report: Report, start = true): string {
  if (report.userName) return report.userName;
  const word = report.role === "teacher" ? "die Lehrkraft" : report.role === "student" ? "das Kind" : "die meldende Person";
  return start ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

/** Was die meldende Person im Moment sieht, in den Wörtern, die sie sieht (nur zur Anzeige, nie einstellbar) */
export function seesText(report: Report): { text: string; sub: string | null } {
  const status = report.reporterStatus ?? "neu";
  const student = report.role === "student";
  const confirm = lastConfirm(report);
  switch (status) {
    case "in_bearbeitung": return { text: "In Bearbeitung", sub: null };
    case "erledigt": {
      const word = student ? "Bearbeitet" : "Erledigt";
      if (report.retestPending) return { text: word, sub: "Dazu die Bitte: „Probiere die Aufgabe noch einmal.“" };
      if (confirm?.ok === true) return { text: word, sub: "Hat bestätigt: Passt jetzt." };
      return { text: word, sub: null };
    }
    case "nicht_geaendert": return { text: "Nicht geändert", sub: null };
    default: return { text: "Neu", sub: null };
  }
}

/** Erklärung zum Bearbeitungsstand unter der Marke */
export function stageSub(report: Report): string {
  const stage = stageOf(report);
  const name = reporterName(report);
  switch (stage) {
    case "passt-nicht": return "Wieder offen nach dem Test.";
    case "arbeit": return report.kind === "suggestion" ? "Zugesagt, noch nicht umgesetzt." : "Geantwortet oder Zwischenstand gesetzt.";
    case "wartet": return `Erledigt, ${name} soll noch einmal testen.`;
    case "erledigt": return lastConfirm(report)?.ok === true ? `Abgeschlossen. ${name} hat bestätigt: Passt jetzt.` : "Abgeschlossen.";
    case "nichts": return report.kind === "suggestion" ? "Abgeschlossen ohne Umsetzung." : "Abgeschlossen, nichts geändert.";
    default: return "Noch niemand hat begonnen.";
  }
}

/** Name der Übung: Titel, sonst „Übung nicht mehr vorhanden“ (nie die interne Kennung) */
export function exerciseName(report: Report): string {
  return report.blockTitle ?? (report.blockId ? "Übung nicht mehr vorhanden" : report.context?.title ?? "Unbekannte Übung");
}

/** Das Thema eines Vorschlags */
export function suggestionTopic(report: Report): string {
  const s = report.suggestion;
  if (!s) return "Ohne Thema";
  if (s.newSubject) {
    // Idee für ein neues Fach: Fach, dazu Thema (wenn es nicht nur das Fach wiederholt) und Jahrgang
    const thema = "newTopic" in s.topic && s.topic.newTopic !== s.newSubject ? s.topic.newTopic : null;
    return [`Neues Fach: ${s.newSubject}`, thema, s.grades ? `Jahrgang ${s.grades}` : null].filter(Boolean).join(" · ");
  }
  return "newTopic" in s.topic ? `Neues Thema: ${s.topic.newTopic}` : s.topic.label;
}

const FEEDBACK_SHORT: Record<FeedbackCategory, string> = { bug: "Fehler", idea: "Idee", other: "Sonstiges" };

/** Überschrift in Liste und Detail */
export function titleOf(report: Report): string {
  if (report.kind === "suggestion") return suggestionTopic(report);
  if (report.kind === "feedback") return FEEDBACK_LABEL[report.category as FeedbackCategory] ?? "Feedback";
  return findingOf(report.category, report.verdict);
}

/** Art als Kurzwort (Marke, Filter) */
export function artOf(report: Report): string {
  if (report.kind === "suggestion") return "Vorschlag";
  if (report.kind === "feedback") return FEEDBACK_SHORT[report.category as FeedbackCategory] ?? "Feedback";
  return ART_LABEL[report.category] ?? report.category;
}

/** Alles, worin die Suche sucht, kleingeschrieben */
export function searchText(report: Report): string {
  return [titleOf(report), artOf(report), report.blockTitle, report.blockId, report.userName, report.className, report.comment, report.adminNote, report.context?.title, report.feedback?.route, report.suggestion?.example, ...(report.messages ?? []).map((message) => message.text)]
    .filter((part): part is string => !!part)
    .join(" ")
    .toLowerCase();
}

/** Zeitpunkt der letzten Aktivität (letzte Nachricht oder Meldung) für die Sortierung */
export function activityOf(report: Report): number {
  const last = report.messages?.at(-1)?.createdAt ?? report.createdAt;
  return Math.max(new Date(report.createdAt).getTime(), new Date(last).getTime());
}
