// Reiter der Fach-Verwaltung dieser App, in der Reihenfolge der Anzeige. Beschriftungen, Symbole, Bereiche und Rechte kommen aus dem Kern
// (packages/kern/src/ui/verwaltung/fachReiter.ts); hier steht nur, was diese App anders hat.
import { fachReiter } from "@schule/kern/src/ui/verwaltung/fachReiter";
import type { AdminTab } from "./router";

export type AdminPageTab = Exclude<AdminTab, "start">;

export const REITER = fachReiter<AdminPageTab>([
  "schule",
  { id: "pruefung", bereich: "Inhalte", text: "Aufgaben prüfen, Entwürfe veröffentlichen" },
  "meldungen", "vorschlaege", "feedback",
  "benutzer", { id: "rollen", text: "Vergeben, wer Aufgaben prüft und wer Claude Code nutzen darf" }, "mcp", "anmeldung", "konto", "notfall", "einladungen", "benachrichtigungen",
  "ferien",
  "version",
]);
