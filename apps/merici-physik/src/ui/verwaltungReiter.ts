// Reiter der Fach-Verwaltung dieser App, in der Reihenfolge der Anzeige. Beschriftungen, Symbole, Bereiche und Rechte kommen aus dem Kern
// (packages/kern/src/ui/verwaltung/fachReiter.ts); hier steht nur, was diese App anders hat.
import { Sparkles } from "lucide-react";
import { fachReiter, symbol } from "@schule/kern/src/ui/verwaltung/fachReiter";
import type { AdminTab } from "./router";

export type AdminPageTab = Exclude<AdminTab, "start">;

export const REITER = fachReiter<AdminPageTab>([
  "schule",
  "meldungen", "vorschlaege", "feedback",
  {
    id: "kiantworten", bereich: "Postfach", label: "KI-Antworten", short: "KI", icon: symbol(Sparkles), fuerAlle: true,
    text: "Geräte, die Kinder bei „Nenne ein Gerät“ eintippen und die nicht in der festen Gerätetabelle stehen. Du entscheidest: richtig oder falsch.",
  },
  "pruefung", "fehler",
  "benutzer", "rollen", "mcp",
  { id: "ki", text: "Alle KI-Einstellungen auf einer Seite: Werkstatt (Chat, Bilder) und Freitext der Kinder" },
  // alte Adresse der KI-Einstellungen
  { id: "kifreitext", alias: "ki" },
  "anmeldung", "konto", "notfall", "einladungen", "benachrichtigungen",
  "ferien",
  "version",
]);
