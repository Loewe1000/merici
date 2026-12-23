// Server-Profil von Merici Latein (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran
  cookies: { session: "mla_session", oidc: "mla_oidc" },
  salts: { mcpPseudonym: "mericilatein-mcp-pseudonym-v1", aiKeys: "mericilatein" },
  mcpIntro: "Übungs-App für Latein (ab Klasse 6)",
  workshopRolle: "eine erfahrene Lateinlehrkraft und Aufgabenautor:in",
  klassenMuster:
"^(?:klasse|kl)?[\\s._-]*0?(?<grade>[1-9]|1[0-3])[\\s._-]?[a-z]{1,2}$",
  teacherRights: ["review"],
  kursniveau: false,
};
