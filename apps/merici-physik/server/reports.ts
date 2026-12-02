// Rückmeldungen: Der Server-Teil liegt im Kern (packages/kern/server/reports.ts), Fachabhängiges in reports.app.ts.
// Diese Datei reicht alles weiter, damit die Importe in der App unverändert bleiben.
export * from "@schule/kern/server/reports.ts";
export { validGapInput } from "./reports.app.ts";
