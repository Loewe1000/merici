// Server-Profil von Merici Mathe (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: alter Name aus Kompatibilität (Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran)
  cookies: { session: "mm_session", oidc: "mm_oidc" },
  salts: { mcpPseudonym: "mericimathe-mcp-pseudonym-v1", aiKeys: "mericimathe" },
  mcpIntro: "Übungs-App für Mathematik (Klasse 5–13)",
  workshopRolle: "eine erfahrene Mathematik-Lehrkraft und Aufgabenautor:in für die Klassen 5 bis 13",
  klassenMuster:
"^(?:klasse|kl|mathematik|mathe|ma|m|(?=(?:ea|ga|lk|gk)[\\s._-]*1[23][\\s._-]?ma\\d*$)(?:ea|ga|lk|gk))?[\\s._-]*0?(?<grade>[1-9]|1[0-3])[\\s._-]?(?:[a-z]{1,2}|ma\\d*)$",
  teacherRights: ["review", "author", "moderator", "topics"],
  kursniveau: true,
};
