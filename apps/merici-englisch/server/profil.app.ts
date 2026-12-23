// Server-Profil von Merici Englisch (Typ und Zugriff: server/profil.ts). Werte nie ändern, sobald die App Daten hat.
import type { ServerProfil } from "@schule/kern/server/profil.ts";

export const serverProfil: ServerProfil = {
  // Cookies und Salze: Sitzungen, Pseudonyme und verschlüsselte KI-Schlüssel hängen daran
  cookies: { session: "men_session", oidc: "men_oidc" },
  salts: { mcpPseudonym: "mericienglisch-mcp-pseudonym-v1", aiKeys: "mericienglisch" },
  mcpIntro: "Übungs-App für Englisch (ab Klasse 5)",
  workshopRolle: "eine erfahrene Englischlehrkraft und Aufgabenautor:in",
  // Klassen („6a“, „Klasse 6a“) und Kurse des Fachs („en6-1“): Kürzel, Jahrgang, dahinter ein Buchstabe, eine Kursnummer mit Trennzeichen oder nichts
  klassenMuster:
"^(?=(?:klasse|kl)?[\\s._-]*\\d{1,2}[\\s._-]?[a-z]{1,2}$|(?:englisch|en|e)[\\s._-]*\\d{1,2}(?:[\\s._-]?[a-z]{1,2}|[\\s._-]\\d{1,2})?$)\\D*0?(?<grade>[1-9]|1[0-3])(?!\\d)",
  teacherRights: ["review"],
  kursniveau: false,
};
