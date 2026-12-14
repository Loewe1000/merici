// Server-Profil: Werte, die nie in den Browser sollen. Typ und Zugriff gleich in allen Apps, Werte in server/profil.app.ts.
//
// ACHTUNG – die Werte nie ändern, sobald die App Daten hat: Cookie-Namen (alle angemeldeten Personen würden abgemeldet),
// Salze (Pseudonyme in MCP-Antworten ändern sich, gespeicherte KI-Schlüssel der Lehrkräfte werden unlesbar).
// Das gilt für Cookies und Salze. teacherRights und kursniveau haben keine Datenfolgen und lassen sich ändern (sie steuern nur das
// Rechte-Menü der Verwaltung und die Kursniveau-Erkennung beim Anlegen von Klassen).

import type { TeacherRight } from "@app/src/shared/api-types.ts";

export interface ServerProfil {
  readonly cookies: {
    /** Sitzungs-Cookie */
    readonly session: string;
    /** kurzlebiges Cookie während der IServ-Anmeldung */
    readonly oidc: string;
  };
  readonly salts: {
    /** Schlüssel der MCP-Pseudonyme (HMAC) */
    readonly mcpPseudonym: string;
    /** Salz der Schlüsselableitung für verschlüsselt abgelegte KI-Schlüssel (HKDF) */
    readonly aiKeys: string;
  };
  /** Anfang der MCP-Anweisung nach dem App-Namen („Übungs-App für Mathematik (Klasse 5–13)“) */
  readonly mcpIntro: string;
  /** KI-Chat der Werkstatt: wer die KI sein soll („Du bist …“), nur Beschreibung der Rolle */
  readonly workshopRolle: string;
  /** Standard-Muster für IServ-Gruppen, die als Klasse oder Kurs gelten (RegExp-Quelltext, benannte Gruppe „grade“) */
  readonly klassenMuster: string;
  /** Rechte, die eine Lehrkraft einzeln bekommen kann (Tabelle teacher_rights, server/rights.ts); Admins haben jedes implizit */
  readonly teacherRights: readonly TeacherRight[];
  /** Kursniveau (eA/gA) aus Gruppenname oder -account erkennen und nach classes.level schreiben (Jahrgang 12/13, Spalte nur in Mathe und Physik) */
  readonly kursniveau: boolean;
}

export { serverProfil } from "@app/server/profil.app.ts";
