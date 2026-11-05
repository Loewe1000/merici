// Server-Profil: Werte, die nie in den Browser sollen. Typ und Zugriff gleich in allen Apps, Werte in server/profil.app.ts.
//
// ACHTUNG – die Werte nie ändern, sobald die App Daten hat: Cookie-Namen (alle angemeldeten Personen würden abgemeldet),
// Salze (Pseudonyme in MCP-Antworten ändern sich, gespeicherte KI-Schlüssel der Lehrkräfte werden unlesbar).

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
}

export { serverProfil } from "@app/server/profil.app.ts";
