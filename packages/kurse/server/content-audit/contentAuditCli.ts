/**
 * npm run audit:content [-- --json audit.json --seeds 50 --verbose --only K1,K3 --welten lager,rakete --workers 4]
 * (--only wählt Kriterien, --welten Welten; --streng: Exit-Code 1, wenn es Verstöße gibt, so ruft der Selbsttest den Audit auf)
 * Druckt je Welt und Kriterium die Zahl der Verstöße samt Level-IDs.
 */
import { writeFileSync } from "node:fs";
import { CRITERIA, formatReport, runContentAudit, type CriterionId } from "./contentAudit.ts";

const args = process.argv.slice(2);
const option = (name: string) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
};
const only = option("only")?.split(",").map((s) => s.trim().toUpperCase()) as CriterionId[] | undefined;
if (only?.some((id) => !CRITERIA.some((c) => c.id === id))) {
  console.error(`Unbekanntes Kriterium. Erlaubt: ${CRITERIA.map((c) => c.id).join(", ")}`);
  process.exit(2);
}
const report = await runContentAudit({
  seeds: option("seeds") ? Number(option("seeds")) : 50,
  criteria: only,
  worlds: option("welten")?.split(",").map((s) => s.trim().toLowerCase()),
  workers: option("workers") ? Number(option("workers")) : undefined,
});
console.log(formatReport(report, { verbose: args.includes("--verbose") }));
const json = option("json");
if (json) {
  writeFileSync(json, JSON.stringify(report, null, 1));
  console.log(`\nJSON geschrieben: ${json}`);
}
const violations = Object.values(report.criteria).reduce((sum, c) => sum + c.violations.length, 0);
process.exit(args.includes("--streng") && violations > 0 ? 1 : 0);
