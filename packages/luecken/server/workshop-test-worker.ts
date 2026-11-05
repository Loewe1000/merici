// Prüflauf einer Werkstatt-Vorlage im Kindprozess (gestartet von server/workshop-test-runner.ts mit Speicherlimit). Meldet
// sich mit { ready }, bekommt den Auftrag { template, seeds, id } und antwortet mit { report } (reines JSON) oder { error }.
import { testTemplate } from "@app/src/content/workshop/validate.ts";
import type { WorkshopTestReport } from "@app/src/shared/api-types.ts";
import { capReport, capSamples, MAX_REPORT_SAMPLE_BYTES } from "./workshop-report.ts";

export { capSamples, MAX_REPORT_SAMPLE_BYTES };

// nur als Kindprozess (IPC); beim bloßen Import (Tests von capSamples) passiert nichts
if (process.send) {
  // Stirbt der Server (Absturz, Neustart), geht auch dieser Prozess: der IPC-Kanal schließt sich
  process.on("disconnect", () => process.exit(0));
  process.on("message", (job: { template: unknown; seeds: number; id: string }) => {
    try {
      const report = testTemplate(job.template, { id: job.id, seeds: job.seeds });
      // reines JSON (Aufgaben können Funktionen/undefined enthalten, die nicht übertragbar wären)
      const plain = JSON.parse(JSON.stringify({ ok: report.ok, issues: report.issues, variety: report.variety, samples: report.samples })) as WorkshopTestReport;
      process.send!({ report: capReport(plain) });
    } catch (error) {
      process.send!({ error: (error as Error).message });
    }
  });
  process.send!({ ready: true });
}
