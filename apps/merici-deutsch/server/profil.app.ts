// Server-Profil von Merici Deutsch (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran
  cookies: { session: "mde_session", oidc: "mde_oidc" },
  salts: { mcpPseudonym: "mericideutsch-mcp-pseudonym-v1", aiKeys: "mericideutsch" },
  mcpIntro: "Übungs-App für Deutsch (Grammatik, ab Klasse 5)",
  workshopRolle: "eine erfahrene Deutschlehrkraft und Aufgabenautor:in",
  klassenMuster:
"^(?:klasse|kl)?[\\s._-]*0?(?<grade>[1-9]|1[0-3])[\\s._-]?[a-z]{1,2}$",
  teacherRights: ["review"],
  kursniveau: false,
};
