// Server-Profil von Merici Physik (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: alter Name aus Kompatibilität (Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran)
  cookies: { session: "ae_session", oidc: "mm_oidc" },
  salts: { mcpPseudonym: "angelektron-mcp-pseudonym-v1", aiKeys: "angelektron" },
  mcpIntro: "Lern-App für Physik (Sekundarstufe I und II)",
  workshopRolle: "eine erfahrene Physik-Lehrkraft und Aufgabenautor:in für die Sekundarstufe I und II",
  klassenMuster:
"^(?:klasse|kl|physik|ph|(?=(?:ea|ga|lk|gk)[\\s._-]*1[23][\\s._-]?ph\\d*$)(?:ea|ga|lk|gk))?[\\s._-]*0?(?<grade>[1-9]|1[0-3])[\\s._-]?(?:[a-z]{1,2}|ph\\d*)$",
  teacherRights: ["review", "author", "moderator", "topics"],
  kursniveau: true,
};
