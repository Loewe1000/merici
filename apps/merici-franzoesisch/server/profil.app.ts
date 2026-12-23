// Server-Profil von Merici Französisch (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran
  cookies: { session: "mfr_session", oidc: "mfr_oidc" },
  salts: { mcpPseudonym: "mericifranzoesisch-mcp-pseudonym-v1", aiKeys: "mericifranzoesisch" },
  mcpIntro: "Übungs-App für Französisch (ab Klasse 6)",
  workshopRolle: "eine erfahrene Französischlehrkraft und Aufgabenautor:in",
  klassenMuster:
"^(?:klasse|kl)?[\\s._-]*0?(?<grade>[1-9]|1[0-3])[\\s._-]?[a-z]{1,2}$",
  teacherRights: ["review"],
  kursniveau: false,
};
