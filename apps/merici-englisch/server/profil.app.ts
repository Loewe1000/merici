// Server-Profil von Merici Englisch (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran
  cookies: { session: "men_session", oidc: "men_oidc" },
  salts: { mcpPseudonym: "mericienglisch-mcp-pseudonym-v1", aiKeys: "mericienglisch" },
  mcpIntro: "Übungs-App für Englisch (ab Klasse 5)",
  workshopRolle: "eine erfahrene Englischlehrkraft und Aufgabenautor:in",
  klassenMuster:
"^(?:klasse|kl)?[\\s._-]*0?(?<grade>[1-9]|1[0-3])[\\s._-]?[a-z]{1,2}$",
  teacherRights: ["review"],
  kursniveau: false,
};
