// Server-Profil von Merici Musik (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran
  cookies: { session: "mu_session", oidc: "mu_oidc" },
  salts: { mcpPseudonym: "mericimusik-mcp-pseudonym-v1", aiKeys: "mericimusik" },
  mcpIntro: "Übungs-App für Musik (Musiktheorie ab Klasse 5)",
  workshopRolle: "eine erfahrene Musik-Lehrkraft und Aufgabenautor:in",
  klassenMuster:
"^(?:klasse|kl|musik|mu)?[\\s._-]*0?(?<grade>[1-9]|1[0-3])[\\s._-]?[a-z]{1,2}$",
  teacherRights: ["review"],
  kursniveau: false,
};
