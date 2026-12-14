// Schalter der einheitlichen Anmeldung (Plan einheitliche Anmeldung, 2.2). Alles hier liest nur Umgebungsvariablen und ist ohne
// Datenbank und ohne @app nutzbar.
//
// KONTO_SCHICHT  global, ohne Fach-Präfix (der Verteiler bricht ab, wenn MATHE__KONTO_SCHICHT o. ä. gesetzt ist, faecher.mjs).
//                Schema konto__*, Zuordnungen, Identitätsabgleich. Standard AUS: ohne den Schalter legt der Code nichts an und
//                verhält sich wie vorher. Die Zahl der Fächer allein schaltet nie ein.
// KONTO_SITZUNG  je Fach (MATHE__KONTO_SITZUNG …; der Verteiler gibt jedem Worker nur seinen eigenen Wert als KONTO_SITZUNG): Ausstellung und
//                Annahme der Konto-Sitzung (Cookie __Host-mer_session) und der Cookie-Wächter. Standard AUS. Sperre, Abmelde-Marke und das
//                Löschen einer alten Konto-Sitzung beim Login laufen unabhängig davon, sobald die Schicht an ist (Plan 2.3, Geltungsbereich).
// KONTO_SESSION_DAYS  Dauer der Konto-Sitzung in Tagen (gleitend), ohne Fach-Präfix, Standard 30.
// KONTO_MCP_ABLAUF  global, ohne Fach-Präfix. Ablauf der MCP-Schlüssel (90 Tage ab last_used_at, nie benutzt ab created_at) und frische
//                Anmeldung (Fach-Sitzung jünger als 15 Minuten) für das Neuerzeugen eines Schlüssels (konto/mcp-ablauf.ts, Plan 2.3).
//                Standard AUS: ohne den Schalter laufen Schlüssel wie bisher unbegrenzt. Unabhängig von KONTO_SCHICHT.
// KONTO_ADMIN_UUIDS  global, ohne Fach-Präfix (der Verteiler bricht bei MATHE__KONTO_ADMIN_UUIDS o. ä. ab). Betreiberliste der Plattform-Admins:
//                iserv_uuid-Werte (Komma oder Leerraum getrennt), nie Anmeldenamen. Geprüft wird die uuid der Konto-Sitzung (aus den Claims der
//                IServ-Anmeldung). Eine Änderung wirkt erst nach Neustart des Containers. Leer: es gibt keine Plattform-Admins.
//                Mit mindestens zwei Werten verlangen heikle Operationen eine zweite Plattform-Admin-Person (Zweitbestätigung), mit einem
//                Wert entfällt sie ausdrücklich (Einzelbetrieb, Audit-Eintrag; konto/plattform-admin.ts, Plan 2.5).
// FAECHER        setzt der Verteiler ausdrücklich in jeder Worker-Umgebung (ohne die Variable kennt ein Worker die Fächerliste
//                nicht). Nur mit mindestens zwei Fächern entsteht ein Konto: bei einem einzelnen Fach gibt es nichts zu verknüpfen.

type Umgebung = Record<string, string | undefined>;

/** Werte, die als „an“ gelten (alles andere, auch ein Tippfehler, gilt als aus: lieber zu wenig als ungewollt ein) */
const AN = new Set(["an", "ein", "ja", "true", "1", "on"]);

/** Ist die Konto-Schicht eingeschaltet? Standard: nein. */
export function kontoSchichtAn(env: Umgebung = process.env): boolean {
  return AN.has((env.KONTO_SCHICHT ?? "").trim().toLowerCase());
}

/** Gilt der Ablauf der MCP-Schlüssel samt frischer Anmeldung beim Neuerzeugen? Standard: nein. */
export function kontoMcpAblaufAn(env: Umgebung = process.env): boolean {
  return AN.has((env.KONTO_MCP_ABLAUF ?? "").trim().toLowerCase());
}

/** Fächer aus FAECHER (klein, ohne Leerzeichen und Dubletten); leer, wenn die Variable fehlt */
export function faecherListe(env: Umgebung = process.env): string[] {
  const roh = (env.FAECHER ?? "").split(",").map((f) => f.trim().toLowerCase()).filter(Boolean);
  return [...new Set(roh)];
}

/**
 * Darf für dieses Fach ein Konto-Schema angelegt und geschrieben werden? Schicht an, mindestens zwei Fächer in FAECHER
 * und das eigene Fach gehört dazu.
 */
export function kontoSchichtAktiv(fach: string, env: Umgebung = process.env): boolean {
  if (!kontoSchichtAn(env)) return false;
  const faecher = faecherListe(env);
  return faecher.length > 1 && faecher.includes(fach);
}

/** Ist die Konto-Sitzung für dieses Fach eingeschaltet? Schicht aktiv (siehe oben) und KONTO_SITZUNG=an. Standard: nein. */
export function kontoSitzungAn(fach: string, env: Umgebung = process.env): boolean {
  return kontoSchichtAktiv(fach, env) && AN.has((env.KONTO_SITZUNG ?? "").trim().toLowerCase());
}

/** Dauer der Konto-Sitzung in Tagen (KONTO_SESSION_DAYS, 1 bis 365, sonst 30) */
export function kontoSitzungTage(env: Umgebung = process.env): number {
  const roh = Number((env.KONTO_SESSION_DAYS ?? "").trim());
  return Number.isFinite(roh) && roh >= 1 && roh <= 365 ? roh : 30;
}

/**
 * Name des Konto-Cookies. Mit Secure (Normalfall, PUBLIC_URL mit https) das Präfix __Host- (Path=/, kein Domain, Secure; schützt gegen
 * Cookie-Tossing unter einer Domain). Ohne Secure (Entwicklung, Image-Schule im internen HTTP-Netz) darf ein Browser das Präfix nicht
 * akzeptieren: dort heißt es mer_session, ohne Präfix und ohne Secure.
 */
export function kontoCookieName(secure: boolean): string {
  return secure ? "__Host-mer_session" : "mer_session";
}

/**
 * Die Namen der vier Fach-Cookies (alte Namen, ändern sich nie, `cookies.session` in server/profil.app.ts jeder App). Die Konto-Sitzung gilt
 * für alle Fächer, und alle Fach-Cookies liegen unter `Path=/` derselben Domain: Abmelden löscht deshalb alle vier (Plan 2.3).
 */
export const FACH_COOKIES: readonly string[] = ["mm_session", "ae_session", "nutrotto_session", "mu_session"];

/** Plattform-Admins aus KONTO_ADMIN_UUIDS: iserv_uuid-Werte in Kleinschreibung ohne Dubletten (Komma, Semikolon oder Leerraum getrennt) */
export function plattformAdminUuids(env: Umgebung = process.env): string[] {
  const roh = (env.KONTO_ADMIN_UUIDS ?? "").split(/[\s,;]+/).map((u) => u.trim().toLowerCase()).filter(Boolean);
  return [...new Set(roh)];
}
