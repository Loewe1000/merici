/**
 * Inhalts-Audit über alle Level und 50 Zufallswelten (Seeds 1..50).
 * Definitionen und Ausnahmen: docs/INHALTS_AUDIT.md. Übersicht mit Level-IDs:
 *   npm run audit:content -- --verbose
 * Die Kriterien-Tests sind absichtlich rot, solange Level das Projektziel verletzen.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  CRITERIA,
  analyzeProgram,
  normalizeSolution,
  runContentAudit,
  sqlConcepts,
  tipLeak,
  type AuditReport,
  type CriterionId,
} from "../content-audit/contentAudit.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";

const SEEDS = 50;
let reportPromise: Promise<AuditReport> | undefined;
const audit = () => (reportPromise ??= runContentAudit({ seeds: SEEDS }));

function expectNoViolations(report: AuditReport, id: CriterionId) {
  const { violations, title, checked } = report.criteria[id];
  const shown = violations
    .slice(0, 40)
    .map((v) => `  ${v.world}/${v.id}: ${v.reason}`)
    .join("\n");
  assert.equal(
    violations.length,
    0,
    `${id} ${title}: ${violations.length} von ${checked} Leveln verletzen das Kriterium.\n${shown}${
      violations.length > 40 ? `\n  … und ${violations.length - 40} weitere (npm run audit:content -- --verbose)` : ""
    }`,
  );
}

test("Audit deckt alle Level ab und nutzt Seeds 1..50", async () => {
  const report = await audit();
  assert.equal(report.levels, tasks.length);
  assert.deepEqual(report.seeds, Array.from({ length: SEEDS }, (_, i) => i + 1));
  assert.ok(report.criteria.K1.checked === tasks.length, "K1 prüft jedes Level");
  assert.ok(report.criteria.K4.checked > 0 && report.criteria.K6.checked > 0);
});

for (const { id, title } of CRITERIA)
  test(`${id}: ${title}`, async () => {
    expectNoViolations(await audit(), id);
  });

// Die Hilfsfunktionen des Audits selbst müssen stimmen (diese Tests sind grün).
test("Konzeptanalyse zählt Sprachkonzepte, nicht Weltbefehle", () => {
  const circle = getTask("immer-wieder")!;
  assert.deepEqual([...analyzeProgram(circle.solution).concepts], ["wiederhole"]);
  const first = getTask("erste-schritte")!;
  assert.equal(analyzeProgram(first.solution).concepts.size, 0);
  const funktion = getTask("eigener-befehl")!;
  assert.deepEqual([...analyzeProgram(funktion.solution).concepts].filter((c) => c === "funktion").length, 1);
  assert.deepEqual(sqlConcepts("SELECT name FROM tiere WHERE art = 'und oder' ORDER BY name -- limit"), ["sql:where", "sql:order-by"]);
});

test("K8-Heuristik erkennt vollständige Lösungen in Tipps", () => {
  const task = getTask("immer-wieder")!;
  assert.ok(tipLeak(task, "Wiederhole viermal: Karotte sammeln, vorwärts."));
  assert.equal(tipLeak(task, "Welche Befehle müssen in jedem Durchlauf stattfinden?"), null);
  assert.equal(tipLeak(task, "Nutze eine Wiederholung und denke ans Sammeln."), null);
  const sql = getTask("db-erste-abfrage")!;
  assert.ok(tipLeak(sql, "Probiere:   select *  from TIERE;"));
  assert.equal(tipLeak(sql, "Der Stern * steht für alle Spalten."), null);
});

test("K6-Normalisierung ignoriert IDs, Leerraum und SQL-Kommentare", () => {
  const a = [{ type: "do", name: "runQuery", args: ["SELECT  * FROM tiere -- alle"], id: "x" }] as any;
  const b = [{ type: "do", name: "runQuery", args: ["select * from tiere;"], id: "y" }] as any;
  assert.equal(normalizeSolution(a), normalizeSolution(b));
});
