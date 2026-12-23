// Schalter der einheitlichen Anmeldung (Plan einheitliche Anmeldung, 2.2). Alles hier liest nur Umgebungsvariablen und ist ohne
// Datenbank und ohne @app nutzbar.
//
// KONTO_SCHICHT  global, ohne Fach-Präfix (der Verteiler bricht ab, wenn MATHE__KONTO_SCHICHT o. ä. gesetzt ist, faecher.mjs).
//                Schema konto__*, Zuordnungen, Identitätsabgleich. Standard AUS: ohne den Schalter legt der Code nichts an und
//                verhält sich wie vorher. Die Zahl der Fächer allein schaltet nie ein.
// KONTO_SITZUNG  je Fach (MATHE__KONTO_SITZUNG …; der Verteiler gibt jedem Worker nur seinen eigenen Wert als KONTO_SITZUNG): Ausstellung und
//                Annahme der Konto-Sitzung (Cookie __Host-mer_session) und der Cookie-Wächter. Standard AUS. Sperre, die Prüfung vorhandener
//                Abmelde-Marken und das Löschen einer alten Konto-Sitzung beim Login laufen unabhängig davon, sobald die Schicht an ist (Plan 2.3,
//                Geltungsbereich). Eine neue Abmelde-Marke („Überall abmelden“) setzt nur ein Fach mit KONTO_SITZUNG=an
//                (konto/abmelden.ts): Mit „aus“ gilt Abmelden wie vorher nur für den Browser. Dazu der Deckel alter Fach-Sitzungen (konto/deckel.ts).
// KONTO_SESSION_DAYS  Dauer der Konto-Sitzung in Tagen (gleitend), ohne Fach-Präfix, Standard 30.
// KONTO_LEERLAUF_MINUTEN  global, ohne Fach-Präfix (Paket 19). Nach so vielen Minuten ohne Eingabe endet die Anmeldung in einem Browser ohne den
//                Haken „Auf diesem Gerät angemeldet bleiben“ (konto/leerlauf.ts); mit Haken und in der installierten App bleibt es bei der gleitenden
//                Dauer. Ganze Zahl von 1 bis 1440. Standard AUS (leer, 0 oder ungültig). Wirkt nur in Fächern mit KONTO_SITZUNG=an.
// KONTO_MCP_ABLAUF  global, ohne Fach-Präfix. Ablauf der MCP-Schlüssel (90 Tage ab last_used_at, nie benutzt ab created_at) und frische
//                Anmeldung (Fach-Sitzung jünger als 15 Minuten) für das Neuerzeugen eines Schlüssels (konto/mcp-ablauf.ts, Plan 2.3).
//                Standard AUS: ohne den Schalter laufen Schlüssel wie bisher unbegrenzt. Unabhängig von KONTO_SCHICHT.
// KONTO_ADMIN_UUIDS  global, ohne Fach-Präfix (der Verteiler bricht bei MATHE__KONTO_ADMIN_UUIDS o. ä. ab). Betreiberliste der Plattform-Admins:
//                iserv_uuid-Werte (Komma oder Leerraum getrennt), nie Anmeldenamen. Geprüft wird die uuid der Konto-Sitzung (aus den Claims der
//                IServ-Anmeldung). Eine Änderung wirkt erst nach Neustart des Containers. Leer: es gibt keine Plattform-Admins.
//                Mit mindestens zwei Werten verlangen heikle Operationen eine zweite Plattform-Admin-Person (Zweitbestätigung), mit einem
//                Wert entfällt sie ausdrücklich (Einzelbetrieb, Audit-Eintrag; konto/plattform-admin.ts, Plan 2.5).
// KONTO_UEBERSICHT  global, ohne Fach-Präfix. Schaltet die Klassenleitung ein (Anträge, Bestätigung, Rechte für die fachübergreifenden Ansichten,
//                Plan 8.1). Standard AUS: ohne den Schalter antworten die Routen mit 404 und die Oberfläche zeigt nichts davon. Unabhängig von
//                KONTO_SCHICHT nutzbar ist es nie: ohne die Schicht (Tabellen, Konto-Sitzung) gibt es auch hier nichts.
// KLASSENLEHRKRAFT_BESTAETIGUNG  global, ohne Fach-Präfix. Wer einen Antrag „Ich bin Klassenlehrkraft von …“ bestätigt: `an` (Standard,
//                Plattform-Admins) oder `zweite-lehrkraft` (zusätzlich eine bereits bestätigte Klassenlehrkraft derselben Klasse, nur als Kette,
//                nie für Verlängerungen und Einzelkinder). Ein Wert `aus` oder ein Tippfehler gilt als `an`: Ankreuzen ohne Bestätigung gibt es nicht.
// KONTO_KLASSENGRUPPEN  global, ohne Fach-Präfix. Muster (regulärer Ausdruck, ohne Beachtung der Groß- und Kleinschreibung) für die
//                Namen der IServ-Gruppen, die als Klasse im Sinne der Klassenleitung gelten (nicht Kurs- und Wahlgruppen). Geprüft wird gegen den
//                Gruppennamen und den Gruppenkonto-Namen. Leer: der neutrale Standard (nackte Klasse wie „7b“, „Klasse 7b“, „Klasse11a“, „12“).
// KONTO_CODE_GEHEIMNIS  global, ohne Fach-Präfix. Geheimnis der Anmeldecodes für alle Fächer (Paket 15: HMAC und verschlüsselte Ablage für den
//                Nachdruck, konto/codes.ts). Liegt nie in der Datenbank: Wer nur eine Kopie von merici.sqlite hat, kann die Codes weder
//                entschlüsseln noch prüfen. Der Verteiler setzt es für alle Fächer gleich (faecher.mjs: aus der .env, sonst aus dem gemeinsamen
//                SESSION_SECRET abgeleitet). Fehlt es (oder ist kürzer als 32 Zeichen), gibt es keine Codes für alle Fächer, nur die je Fach.
//                Ein neuer Wert macht alle ausgegebenen Codes für alle Fächer ungültig.
// KONTO_VERWALTUNG  global, ohne Fach-Präfix (Paket 17). Fachunabhängige Verwaltung unter <PUBLIC_URL>/verwaltung/ (Verteiler, Routen
//                /api/verwaltung/*, Umleitungen der Fach-Apps). Standard AUS: ohne den Schalter antworten die Routen mit 404, die Fach-Verwaltung behält
//                alle Reiter und nichts leitet um. Wirkt nur mit Konto-Schicht und Konto-Sitzung.
// KONTO_TEST_DATUM  nur im Testsystem (TESTSYSTEM_HINWEIS gesetzt), siehe konto/uhr.ts.
// FAECHER        setzt der Verteiler ausdrücklich in jeder Worker-Umgebung (ohne die Variable kennt ein Worker die Fächerliste
//                nicht). Nur mit mindestens zwei Fächern entsteht ein Konto: bei einem einzelnen Fach gibt es nichts zu verknüpfen.

type Umgebung = Record<string, string | undefined>;

/** Werte, die als „an“ gelten (alles andere, auch ein Tippfehler, gilt als aus: lieber zu wenig als ungewollt ein) */
const AN = new Set(["an", "ein", "ja", "true", "1", "on"]);

/** Geheimnis der Codes für alle Fächer (KONTO_CODE_GEHEIMNIS, mindestens 32 Zeichen) oder null: dann keine Codes für alle Fächer */
export function kontoCodeGeheimnis(env: Umgebung = process.env): string | null {
  const wert = (env.KONTO_CODE_GEHEIMNIS ?? "").trim();
  return wert.length >= 32 ? wert : null;
}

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

/**
 * Fächer mit Konto-Sitzung (KONTO_SITZUNG_FAECHER, setzt nur der Verteiler, faecher.mjs), geschnitten mit FAECHER. Nur diese lesen die
 * Benachrichtigungen für alle Fächer; „Mein Konto“ bietet nur sie an. Ohne die Variable (kein Verteiler) nur das eigene Fach, wenn dort die
 * Konto-Sitzung an ist: lieber zu wenig anbieten als eine Einstellung, die nicht wirkt.
 */
export function kontoSitzungFaecherListe(fach: string, env: Umgebung = process.env): string[] {
  const faecher = faecherListe(env);
  const roh = env.KONTO_SITZUNG_FAECHER;
  const liste = roh === undefined
    ? (kontoSitzungAn(fach, env) ? [fach] : [])
    : roh.split(",").map((f) => f.trim().toLowerCase()).filter((f) => faecher.includes(f));
  return [...new Set(liste)];
}

/** Dauer der Konto-Sitzung in Tagen (KONTO_SESSION_DAYS, 1 bis 365, sonst 30) */
export function kontoSitzungTage(env: Umgebung = process.env): number {
  const roh = Number((env.KONTO_SESSION_DAYS ?? "").trim());
  return Number.isFinite(roh) && roh >= 1 && roh <= 365 ? roh : 30;
}

/** Längste einstellbare Leerlauf-Frist in Minuten (ein Tag) */
const LEERLAUF_MAX_MINUTEN = 24 * 60;

/** Leerlauf-Frist in Minuten (KONTO_LEERLAUF_MINUTEN, ganze Zahl von 1 bis 1440) oder 0: aus (Standard, auch bei einem ungültigen Wert) */
export function kontoLeerlaufMinuten(env: Umgebung = process.env): number {
  const roh = (env.KONTO_LEERLAUF_MINUTEN ?? "").trim();
  const wert = /^\d{1,5}$/.test(roh) ? Number(roh) : 0;
  return wert <= LEERLAUF_MAX_MINUTEN ? wert : 0;
}

/** Ist KONTO_LEERLAUF_MINUTEN gesetzt, aber unbrauchbar? Dann ist die Frist aus, und der Start sagt es im Protokoll. */
export function kontoLeerlaufUngueltig(env: Umgebung = process.env): boolean {
  const roh = (env.KONTO_LEERLAUF_MINUTEN ?? "").trim();
  return roh !== "" && !/^0+$/.test(roh) && kontoLeerlaufMinuten(env) === 0;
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
 * Die Namen aller Fach-Cookies (alte Namen, ändern sich nie, `cookies.session` in server/profil.app.ts jeder App). Die Konto-Sitzung gilt
 * für alle Fächer, und alle Fach-Cookies liegen unter `Path=/` derselben Domain: Abmelden löscht deshalb alle (Plan 2.3).
 */
export const FACH_COOKIES: readonly string[] = ["mm_session", "ae_session", "nutrotto_session", "mu_session", "mde_session", "men_session", "mfr_session", "mes_session", "mla_session"];

/** Plattform-Admins aus KONTO_ADMIN_UUIDS: iserv_uuid-Werte in Kleinschreibung ohne Dubletten (Komma, Semikolon oder Leerraum getrennt) */
export function plattformAdminUuids(env: Umgebung = process.env): string[] {
  const roh = (env.KONTO_ADMIN_UUIDS ?? "").split(/[\s,;]+/).map((u) => u.trim().toLowerCase()).filter(Boolean);
  return [...new Set(roh)];
}

/** Ist die Klassenleitung (Anträge, Rechte der fachübergreifenden Ansichten) eingeschaltet? Standard: nein. */
export function kontoUebersichtAn(env: Umgebung = process.env): boolean {
  return AN.has((env.KONTO_UEBERSICHT ?? "").trim().toLowerCase());
}

/** Ist die fachunabhängige Verwaltung (Paket 17) eingeschaltet? Standard: nein. */
export function kontoVerwaltungAn(env: Umgebung = process.env): boolean {
  return AN.has((env.KONTO_VERWALTUNG ?? "").trim().toLowerCase());
}

export type KlassenlehrkraftBestaetigung = "an" | "zweite-lehrkraft";

/** Wer bestätigt Anträge der Klassenleitung? Nur `an` (Standard) oder `zweite-lehrkraft`; alles andere, auch `aus`, gilt als `an`. */
export function klassenlehrkraftBestaetigung(env: Umgebung = process.env): KlassenlehrkraftBestaetigung {
  return (env.KLASSENLEHRKRAFT_BESTAETIGUNG ?? "").trim().toLowerCase() === "zweite-lehrkraft" ? "zweite-lehrkraft" : "an";
}

/**
 * Neutraler Standard für die Namen der Klassengruppen: eine nackte Klasse „7b“, „10“, „5a“, auch „Klasse 7b“ oder „Klasse11a“ (Oberstufe).
 * Kurs- und Wahlgruppen („Mathe 11 GK“, „Förderkurs 7“, „Abitur2027“) gelten nicht. Schulkonkretes steht nie hier, sondern in KONTO_KLASSENGRUPPEN.
 */
export const KLASSENGRUPPEN_STANDARD = "^(?:klasse[\\s._-]*)?\\d{1,2}[a-z]?$";

const muster = new Map<string, RegExp>();

/** Das Muster der Klassengruppen (KONTO_KLASSENGRUPPEN oder der Standard); ein ungültiger Ausdruck fällt mit einer Zeile im Protokoll auf den Standard zurück */
export function klassengruppenMuster(env: Umgebung = process.env): RegExp {
  const roh = (env.KONTO_KLASSENGRUPPEN ?? "").trim();
  const quelle = roh || KLASSENGRUPPEN_STANDARD;
  let m = muster.get(quelle);
  if (!m) {
    try {
      m = new RegExp(quelle, "i");
    } catch (fehler) {
      console.error(`[konto] KONTO_KLASSENGRUPPEN ist kein gültiger regulärer Ausdruck, es gilt der Standard: ${(fehler as Error).message}`);
      m = new RegExp(KLASSENGRUPPEN_STANDARD, "i");
    }
    muster.set(quelle, m);
  }
  return m;
}

/** Gilt diese IServ-Gruppe (Anzeigename, Gruppenkonto-Name) als Klassengruppe? Mindestens einer der Texte muss auf das Muster passen. */
export function istKlassengruppe(texte: (string | null | undefined)[], env: Umgebung = process.env): boolean {
  const m = klassengruppenMuster(env);
  return texte.some((t) => typeof t === "string" && t.trim() !== "" && m.test(t.trim()));
}
