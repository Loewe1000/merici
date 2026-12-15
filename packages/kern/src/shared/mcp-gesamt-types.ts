// Ein MCP-Zugang für alle Fächer (Plan einheitliche Anmeldung, Paket 17.6): Typen der Routen /api/verwaltung/mcp/schluessel, gemeinsam für Server und
// Oberfläche („Mein Zugang“). Die Bereiche sind dieselben wie MCP_SCOPES in jedem Fach (ein Test hält sie gleich).

export const MCP_BEREICHE = ["lesen", "bearbeiten", "verteilen", "ergebnisse"] as const;
export type McpBereich = (typeof MCP_BEREICHE)[number];

/** Höchstzahl gültiger Schlüssel je Person */
export const MCP_GESAMT_MAX = 5;

export interface McpGesamtSchluessel {
  id: string;
  name: string;
  bereiche: McpBereich[];
  faecher: string[];
  angelegt: string;
  zuletzt: string | null;
}

/** Fach in der Auswahl: `rolle` heißt, die Person hat dort die Rolle „MCP“; null: das Fach antwortet gerade nicht */
export interface McpGesamtFach { fach: string; rolle: boolean | null }

/** Antwort von GET /api/verwaltung/mcp/schluessel */
export interface McpGesamtListe {
  schluessel: McpGesamtSchluessel[];
  faecher: McpGesamtFach[];
  /** Adresse des gemeinsamen MCP-Servers (<PUBLIC_URL>/mcp) */
  adresse: string;
  /** die Anmeldung ist frisch genug für einen neuen Schlüssel */
  frisch: boolean;
  /** Schlüssel laufen 90 Tage nach der letzten Benutzung ab (KONTO_MCP_ABLAUF) */
  ablauf: boolean;
}

/** Antwort von POST /api/verwaltung/mcp/schluessel: Der Schlüssel steht nur hier im Klartext */
export interface McpGesamtErstellt {
  token: string;
  info: McpGesamtSchluessel;
  /** fertiger Befehl für Claude Code */
  befehl: string;
}
