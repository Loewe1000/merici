// Reiter der Fach-Verwaltung dieser App (rein, ohne Oberfläche, testbar): Bereiche und Rechte. Darstellung: packages/kern/src/ui/verwaltung/Reiterleiste.tsx,
// Beschriftungen und Symbole: TeacherReports.tsx.
import type { AdminTab } from "./router";

export type AdminPageTab = Exclude<AdminTab, "start">;

/** Bereiche der Verwaltung: Startseite zeigt sie als Listen, Unterseiten zeigen nur die Reiter ihres Bereichs */
export const AREAS: { title: string; tabs: AdminPageTab[] }[] = [
  { title: "Überblick", tabs: ["schule"] },
  { title: "Postfach", tabs: ["meldungen", "vorschlaege", "feedback", "kiantworten"] },
  { title: "Aufgabenqualität", tabs: ["pruefung", "fehler"] },
  { title: "Zugänge", tabs: ["benutzer", "rollen", "mcp", "ki", "anmeldung", "konto", "notfall", "einladungen", "benachrichtigungen"] },
  { title: "Schulkalender", tabs: ["ferien"] },
  { title: "Betrieb", tabs: ["version"] },
];

export interface ReiterLage {
  /** Admin dieses Fachs */
  admin: boolean;
  /** Recht „Aufgaben prüfen“ */
  pruefen: boolean;
  /** Rolle „MCP“ */
  mcp: boolean;
  /** Einladungen eingeschaltet (EINLADUNGEN) */
  einladungen: boolean;
  /** Status der Konten erlaubt den Reiter (kontenTabSichtbar) */
  kontenSichtbar: boolean;
  /** Verwaltung an der Wurzel (Konto-Sitzung und KONTO_VERWALTUNG) */
  verwaltungZentral: boolean;
  /**
   * Plattform-Admin laut Status der Konten. Mit der Verwaltung an der Wurzel verwaltet er die Konten dort, der Reiter „Konten“ entfällt hier.
   * Fach-Admins ohne Plattform-Recht behalten ihn (Fach-Zuordnungen der Konten wie bisher, Plan 17.1 Nr. 3).
   */
  plattformAdmin: boolean;
}

/** Welche Reiter sieht diese Person? (Admins alles; andere Lehrkräfte nur „Prüfung“ mit dem Recht „Aufgaben prüfen“ und/oder „MCP-Zugang“ mit der Rolle „MCP“) */
export function reiterErlaubt(lage: ReiterLage): (item: AdminPageTab) => boolean {
  // Paket 17.3: mit der Verwaltung an der Wurzel gelten die Ferien für alle Fächer und stehen dort unter „Einstellungen“, ebenso die Version für
  // Plattform-Admins. Fach-Admins ohne Plattform-Recht sehen die Version weiter im Fach (dort gibt es für sie keinen „Betrieb“).
  return (item) => (item === "ferien" && lage.verwaltungZentral) || (item === "version" && lage.verwaltungZentral && lage.plattformAdmin) ? false : item === "konto" ? lage.kontenSichtbar && !(lage.verwaltungZentral && lage.plattformAdmin) : item === "einladungen" ? lage.admin && lage.einladungen : lage.admin || item === "kiantworten" || (item === "pruefung" && lage.pruefen) || (item === "mcp" && lage.mcp);
}
