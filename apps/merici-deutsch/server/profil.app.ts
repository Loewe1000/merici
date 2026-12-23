// Server-Profil von Merici Deutsch (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran
  cookies: { session: "mde_session", oidc: "mde_oidc" },
  salts: { mcpPseudonym: "mericideutsch-mcp-pseudonym-v1", aiKeys: "mericideutsch" },
  mcpIntro: "Übungs-App für Deutsch (Grammatik, ab Klasse 5)",
  workshopRolle: "eine erfahrene Deutschlehrkraft und Aufgabenautor:in",
  // Klassen („6a“, „Klasse 6a“) und Kurse des Fachs („de6-1“): Kürzel, Jahrgang, dahinter ein Buchstabe, eine Kursnummer mit Trennzeichen oder nichts
  klassenMuster:
"^(?=(?:klasse|kl)?[\\s._-]*\\d{1,2}[\\s._-]?[a-z]{1,2}$|(?:deutsch|de|d)[\\s._-]*\\d{1,2}(?:[\\s._-]?[a-z]{1,2}|[\\s._-]\\d{1,2})?$)\\D*0?(?<grade>[1-9]|1[0-3])(?!\\d)",
  teacherRights: ["review"],
  kursniveau: false,
};
