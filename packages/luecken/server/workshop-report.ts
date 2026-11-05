// Prüfbericht begrenzen: Meldungen zitieren die Vorlage (Text der Autor:in) und können beliebig lang werden. Der Kindprozess
// kürzt sie vor dem Senden; der Server kürzt noch einmal (das Ergebnis des Kindprozesses gilt nicht als vertrauenswürdig).

import type { WorkshopTestReport } from "@app/src/shared/api-types.ts";

/** längste Meldung im Prüfbericht (Zeichen) */
export const MAX_ISSUE_CHARS = 300;
/** längste Ortsangabe einer Meldung */
export const MAX_WHERE_CHARS = 200;
/** höchstens so viele Meldungen (Fehler zuerst) */
export const MAX_ISSUES = 100;

/** Beispielaufgaben im Bericht höchstens so groß (UTF-8-Bytes des JSON) – der Rest fällt weg, ok/issues/variety bleiben */
export const MAX_REPORT_SAMPLE_BYTES = 200 * 1024;

export type Sample = { level: number; task: unknown };

/** Beispiele der Reihe nach behalten, solange sie zusammen unter dem Limit bleiben; eine zu große Aufgabe wird übersprungen */
export function capSamples(samples: Sample[], limit = MAX_REPORT_SAMPLE_BYTES): Sample[] {
  const kept: Sample[] = [];
  let total = 2;
  for (const sample of samples) {
    const size = Buffer.byteLength(JSON.stringify(sample)) + 1;
    if (total + size > limit) continue;
    kept.push(sample);
    total += size;
  }
  return kept;
}

const clip = (text: unknown, max: number): string => {
  const value = typeof text === "string" ? text : String(text ?? "");
  return value.length > max ? value.slice(0, max - 1) + "…" : value;
};

/** Meldungen kürzen und zählen (Fehler vor Hinweisen), Beispiele auf die Gesamtgröße begrenzen */
export function capReport(report: WorkshopTestReport): WorkshopTestReport {
  const issues = (Array.isArray(report.issues) ? report.issues : []).map((i) => ({
    level: i.level === "error" ? "error" as const : "warning" as const,
    where: clip(i.where, MAX_WHERE_CHARS),
    message: clip(i.message, MAX_ISSUE_CHARS),
  }));
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level !== "error");
  const kept = [...errors, ...warnings].slice(0, MAX_ISSUES);
  const dropped = issues.length - kept.length;
  if (dropped > 0) kept[kept.length - 1] = { level: kept[kept.length - 1].level, where: "", message: `… und ${dropped + 1} weitere Meldungen (nicht alle angezeigt).` };
  const variety = (Array.isArray(report.variety) ? report.variety : []).slice(0, 20);
  return { ok: report.ok === true, issues: kept, variety, samples: capSamples(Array.isArray(report.samples) ? report.samples : []) };
}
