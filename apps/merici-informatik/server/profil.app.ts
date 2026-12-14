// Server-Profil von Merici Informatik (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: alter Name aus Kompatibilität (Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran)
  cookies: { session: "nutrotto_session", oidc: "nutrotto_oidc" },
  salts: { mcpPseudonym: "nutrotto-mcp-pseudonym-v1", aiKeys: "nutrotto" },
  mcpIntro: "Übungs-App für Informatik (Programmieren und Codieren)",
  workshopRolle: "eine erfahrene Informatik-Lehrkraft und Aufgabenautor:in",
  klassenMuster:
"^(?:klasse|kl|informatik|info|inf)?[\\s._-]*0?(?<grade>[1-9]|1[0-3])[\\s._-]?[a-z]{1,2}$",
  teacherRights: ["review"],
  kursniveau: false,
};
