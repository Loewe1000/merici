// Mitteilungen der Merici-App als Ganzes und Benachrichtigungen für alle Fächer (Plan einheitliche Anmeldung, Paket 16 und Ergänzung).
//
// 1. Push-Abos der Konto-Person (Tabelle konto__push_abo): Der Service Worker an der Wurzel (/sw.js, Bereich /, apps/merici-alle) meldet ein
//    Gerät für die Konto-Person an, nicht für ein Fach. Jedes Fach schickt seine Mitteilungen wie bisher an die eigenen Fach-Abos und
//    zusätzlich an die Konto-Abos der zugeordneten Person, wenn das Fach dort gewählt ist. Titel mit dem Fach vorn („Physik: …“), Ziel
//    /<fach>/#/… . Vor jedem Versand gelten Sperre und Abmelde-Marke wie bei den Fach-Abos (push-pruefung.ts): gesperrt löscht alle Abos der
//    Person, die Marke die älteren.
// 2. Benachrichtigungen für alle Fächer (konto__benachrichtigung): je Art ein Eintrag für alle Fächer (fach NULL) und je Fach eine Abweichung.
//    Beim Versand eines Fachs gilt der erste Treffer: Eintrag dieses Fachs, sonst Eintrag für alle Fächer, sonst die bisherige Einstellung
//    im Fach (push_prefs, bleibt immer als Rückfallstufe stehen), sonst der Standard der Art. Personen ohne Zuordnung behalten nur die Fach-Einstellung.
//    Der Standard der Art ist mit Konto-Schicht und KONTO_VERWALTUNG die Schuleinstellung „mitteilungen-standard“ (Paket 17.3, Fach-Zeile vor alle
//    Fächer, schul-einstellung.ts artStandard; angewandt in push/store.ts pushPrefEnabled), sonst „aus“.
//
// Alles nur, wenn die Konto-Schicht läuft UND dieses Fach Konto-Sitzungen annimmt (KONTO_SITZUNG=an). Sonst liefern alle Funktionen
// „nichts“ (keine Abos, keine Entscheidung), und das Fach verhält sich wie vorher.
//
// Schlüssel (VAPID) der Konto-Abos: für alle Fächer derselbe, sonst nähme der Push-Dienst die Mitteilungen eines anderen Fachs nicht an.
// Er wird aus dem Geheimnis der Codes für alle Fächer abgeleitet (KONTO_CODE_GEHEIMNIS, für alle Fächer gleich, nie in der Datenbank) und
// liegt nirgends. Ohne dieses Geheimnis gibt es keine Mitteilungen der Merici-App. Ein neues Geheimnis ergibt neue Schlüssel: Die Startseite
// meldet das Gerät dann beim nächsten Öffnen neu an. Abos mit dem alten Schlüssel (Spalte schluessel) fallen vor dem Versand und beim Aufräumen
// weg, statt bis zur 120-Tage-Frist bei jedem Versand am Push-Dienst zu scheitern (403).
//
// Ohne Laufzeit-Import von @app. Die Konto-Tabellen nur über roh() derselben Verbindung (Wächterregel).

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { aboAnmeldungBeendet, vergissAboAnmeldung } from "./leerlauf.ts";
import { personDerFachPerson } from "./personen.ts";
import { fachFilterDerPerson } from "./sichtbare-faecher.ts";
import { kontoCodeGeheimnis, kontoSitzungFaecherListe } from "./schalter.ts";
import { kontoKontext, type KontoKontext } from "./sitzung.ts";
import { fachName } from "../../src/shared/konto-types.ts";
import type { PushFachWahl } from "../../src/shared/mail-types.ts";
import { sendPush, type PushMessage, type PushOutcome, type PushSubscriptionKeys, type VapidKeys } from "../push/webpush.ts";

type Umgebung = Record<string, string | undefined>;

/** höchstens so viele Geräte mit der Merici-App je Person (ältere werden ersetzt) */
export const MAX_KONTO_ABOS = 8;
const TAG = 24 * 60 * 60 * 1000;
const FACH = /^[a-z][a-z-]{0,30}$/;

// --- Schlüssel ------------------------------------------------------------------------------------------------------------

export interface KontoVapid { publicKey: string; privateKey: string; subject: string }

const vapidMerker = new Map<string, { publicKey: string; privateKey: string }>();

/**
 * Schlüsselpaar der Konto-Abos, abgeleitet aus KONTO_CODE_GEHEIMNIS (HMAC mit eigenem Zweck, gültiger Punkt auf P-256), oder null ohne
 * Geheimnis. Für alle Fächer gleich, weil das Geheimnis für alle Fächer gleich ist.
 */
export function kontoVapid(env: Umgebung = process.env): KontoVapid | null {
  const geheimnis = kontoCodeGeheimnis(env);
  if (!geheimnis) return null;
  let paar = vapidMerker.get(geheimnis);
  if (!paar) {
    for (let zaehler = 0; zaehler < 16 && !paar; zaehler++) {
      const d = crypto.createHmac("sha256", geheimnis).update(`merici|konto-vapid|${zaehler}`).digest();
      try {
        const ecdh = crypto.createECDH("prime256v1");
        ecdh.setPrivateKey(d);
        paar = { publicKey: ecdh.getPublicKey().toString("base64url"), privateKey: d.toString("base64url") };
      } catch { /* außerhalb der Gruppe (äußerst selten): nächster Zähler */ }
    }
    if (!paar) return null;
    vapidMerker.set(geheimnis, paar);
  }
  return { ...paar, subject: vapidSubject(env) };
}

/** Kennung eines öffentlichen Schlüssels (für konto__push_abo.schluessel): kurz, nicht umkehrbar nötig, nur zum Vergleich */
export function schluesselKennung(publicKey: string): string {
  return crypto.createHash("sha256").update(publicKey).digest("base64url").slice(0, 16);
}

/** Kennung des aktuellen Schlüssels oder null ohne Geheimnis */
export function aktuelleSchluesselKennung(env: Umgebung = process.env): string | null {
  const v = kontoVapid(env);
  return v ? schluesselKennung(v.publicKey) : null;
}

function vapidSubject(env: Umgebung): string {
  try {
    const url = new URL((env.PUBLIC_URL ?? "").trim());
    if (url.protocol === "https:") return url.origin;
  } catch { /* keine Adresse */ }
  return "mailto:admin@localhost";
}

// --- Zusammenhang ---------------------------------------------------------------------------------------------------------

/**
 * Konto-Zusammenhang für Mitteilungen und Benachrichtigungen: nur mit laufender Schicht und KONTO_SITZUNG=an in diesem Fach, sonst null.
 * `secure` zählt nur für das Lesen der Konto-Sitzung (Name des Cookies), nicht für die Tabellen.
 */
export function kontoPushKontext(db: DatabaseSync, env: Umgebung = process.env, secure = true): KontoKontext | null {
  const k = kontoKontext(db, secure, env);
  return k && k.sitzungAn ? k : null;
}

/** Fächer einer Liste (kommagetrennt in der Tabelle): nur gültige Schlüssel, ohne Dubletten, in fester Reihenfolge */
export function faecherAusText(text: string | null | undefined): string[] {
  return [...new Set(String(text ?? "").split(",").map((f) => f.trim()).filter((f) => FACH.test(f)))].sort();
}

const imText = (fach: string) => `%,${fach},%`;

// --- Abos -----------------------------------------------------------------------------------------------------------------

/** `schluessel`: Kennung des öffentlichen Schlüssels, mit dem das Gerät angemeldet ist (schluesselKennung); leer = unbekannt (bleibt) */
export interface KontoAboEingabe { endpoint: string; p256dh: string; auth: string; device?: string | null; schluessel?: string }
export interface KontoAboZeile { id: string; endpoint: string; p256dh: string; auth: string; faecher: string; device: string | null; schluessel: string; created_at: string; last_ok_at: string | null }
const ABO_SPALTEN = "id, endpoint, p256dh, auth, faecher, device, schluessel, created_at, last_ok_at";

/**
 * Gerät der Merici-App für die Person anmelden oder auffrischen. Dasselbe Gerät (endpoint) gehört immer der zuletzt angemeldeten Person
 * (geteiltes iPad). `faecher`: die gewählten Fächer; ohne Angabe bleiben sie bei einem bekannten Gerät der Person, sonst keine.
 */
export function speichereKontoAbo(roh: KontoRoh, personId: string, eingabe: KontoAboEingabe, faecher: string[] | null, jetzt = new Date().toISOString()): void {
  inTransaktion(roh, () => {
    const alt = eine<{ person_id: string; faecher: string }>(roh, "SELECT person_id, faecher FROM konto__push_abo WHERE endpoint = ?", eingabe.endpoint);
    const liste = faecher ?? (alt && alt.person_id === personId ? faecherAusText(alt.faecher) : []);
    const text = faecherAusText(liste.join(",")).join(",");
    const device = eingabe.device?.slice(0, 80) ?? null;
    const schluessel = (eingabe.schluessel ?? "").slice(0, 40);
    if (alt) {
      // created_at immer neu (wie addDevice bei den Fach-Abos): Auffrischen geht nur angemeldet, also nach einer Abmelde-Marke. Bliebe die
      // Zeit der ersten Anmeldung, löschte der nächste Versand das Gerät nach jedem Abmelden und neu Anmelden.
      schreibe(
        roh,
        "UPDATE konto__push_abo SET p256dh = ?, auth = ?, device = ?, faecher = ?, schluessel = ?, created_at = ?, person_id = ? WHERE endpoint = ?",
        eingabe.p256dh, eingabe.auth, device, text, schluessel, jetzt, personId, eingabe.endpoint,
      );
    } else {
      schreibe(
        roh,
        "INSERT INTO konto__push_abo (id, person_id, endpoint, p256dh, auth, faecher, device, schluessel, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        crypto.randomUUID(), personId, eingabe.endpoint, eingabe.p256dh, eingabe.auth, text, device, schluessel, jetzt,
      );
    }
    const zuViel = alle<{ id: string }>(roh, "SELECT id FROM konto__push_abo WHERE person_id = ? ORDER BY created_at DESC, id LIMIT -1 OFFSET ?", personId, MAX_KONTO_ABOS);
    for (const z of zuViel) schreibe(roh, "DELETE FROM konto__push_abo WHERE id = ?", z.id);
  });
}

export function entferneKontoAbo(roh: KontoRoh, personId: string, endpoint: string): void {
  schreibe(roh, "DELETE FROM konto__push_abo WHERE person_id = ? AND endpoint = ?", personId, endpoint);
}

export function kontoAboDerPerson(roh: KontoRoh, personId: string, endpoint: string): KontoAboZeile | undefined {
  return eine<KontoAboZeile>(roh, `SELECT ${ABO_SPALTEN} FROM konto__push_abo WHERE person_id = ? AND endpoint = ?`, personId, endpoint);
}

/** Konto-Person einer Fach-Person für Mitteilungen und Benachrichtigungen, oder null (Schicht oder Konto-Sitzung aus, keine Zuordnung) */
export function kontoPersonFuerPush(db: DatabaseSync, userId: string, env: Umgebung = process.env): { k: KontoKontext; person: string } | null {
  const k = kontoPushKontext(db, env);
  if (!k) return null;
  const person = personDerFachPerson(k.roh, k.fach, userId);
  return person ? { k, person } : null;
}

/**
 * Hat die Fach-Person mindestens ein Gerät der Merici-App, auf dem dieses Fach gewählt ist? Nur lesend (für das Einreihen). Wirft bei einem
 * Fehler der Datenbank; der Aufrufer entscheidet.
 */
export function hatKontoAbo(db: DatabaseSync, userId: string, env: Umgebung = process.env): boolean {
  const p = kontoPersonFuerPush(db, userId, env);
  if (!p) return false;
  return !!eine(p.k.roh, "SELECT 1 AS x FROM konto__push_abo WHERE person_id = ? AND (',' || faecher || ',') LIKE ?", p.person, imText(p.k.fach));
}

/** Fach-Personen (users.id dieses Fachs), deren Konto-Person ein Gerät der Merici-App mit diesem Fach hat. Leer ohne Schicht. */
export function fachPersonenMitKontoAbo(db: DatabaseSync, env: Umgebung = process.env): string[] {
  const k = kontoPushKontext(db, env);
  if (!k) return [];
  return alle<{ user_id: string }>(
    k.roh,
    `SELECT DISTINCT z.user_id FROM konto__zuordnung z
     JOIN konto__person p ON p.id = z.person_id AND p.state = 'aktiv'
     JOIN konto__push_abo a ON a.person_id = z.person_id
     WHERE z.fach = ? AND (',' || a.faecher || ',') LIKE ?`,
    k.fach, imText(k.fach),
  ).map((r) => r.user_id);
}

export interface KontoVersand {
  fach: string;
  abos: KontoAboZeile[];
}

/**
 * Geräte der Merici-App für den Versand einer Mitteilung dieses Fachs an die Fach-Person, nach Sperre und Abmelde-Marke: Ist die Person
 * gesperrt, werden alle ihre Abos gelöscht und es gibt keine; Abos vor der Marke werden gelöscht. Nur Abos, auf denen das Fach gewählt
 * ist. Null ohne Schicht, ohne Konto-Sitzung in diesem Fach oder ohne Zuordnung. Wirft, wenn die Prüfung scheitert (fail-closed).
 */
export function kontoAbosFuerVersand(db: DatabaseSync, userId: string, env: Umgebung = process.env): KontoVersand | null {
  const p = kontoPersonFuerPush(db, userId, env);
  if (!p) return null;
  const { k, person } = p;
  const zustand = eine<{ state: string }>(k.roh, "SELECT state FROM konto__person WHERE id = ?", person);
  if (!zustand) throw new Error("Konto-Person der Zuordnung fehlt");
  if (zustand.state === "gesperrt") {
    schreibe(k.roh, "DELETE FROM konto__push_abo WHERE person_id = ?", person);
    return { fach: k.fach, abos: [] };
  }
  const marke = eine<{ zeit: string }>(k.roh, "SELECT zeit FROM konto__abmeldung WHERE person_id = ?", person);
  if (marke) schreibe(k.roh, "DELETE FROM konto__push_abo WHERE person_id = ? AND created_at < ?", person, marke.zeit);
  // mit einem alten Schlüssel angemeldet (neues KONTO_CODE_GEHEIMNIS): der Push-Dienst nähme nichts mehr an, die Startseite meldet neu an
  const kennung = aktuelleSchluesselKennung(env);
  if (kennung) schreibe(k.roh, "DELETE FROM konto__push_abo WHERE person_id = ? AND schluessel <> '' AND schluessel <> ?", person, kennung);
  loescheBeendeteAbos(k, person);
  // der Titel nennt das Fach: ein Fach nur für Plattform-Admins schickt an niemanden sonst (die Abos bleiben für die anderen Fächer)
  if (!fachFilterDerPerson(k.roh, person, env)(k.fach)) return { fach: k.fach, abos: [] };
  const abos = alle<KontoAboZeile>(
    k.roh,
    `SELECT ${ABO_SPALTEN} FROM konto__push_abo WHERE person_id = ? AND (',' || faecher || ',') LIKE ? ORDER BY created_at`,
    person, imText(k.fach),
  );
  return { fach: k.fach, abos };
}

/** Geräte der Merici-App, deren Anmeldung durch „Abmelden“ oder Inaktivität endete (Paket 19, konto/leerlauf.ts); ohne Person: alle. Liefert die Zahl. */
function loescheBeendeteAbos(k: KontoKontext, person: string | null): number {
  if (!k.sitzungAn) return 0;
  let n = 0;
  for (const { id, endpoint } of alle<{ id: string; endpoint: string }>(k.roh, "SELECT id, endpoint FROM konto__push_abo WHERE ? IS NULL OR person_id = ?", person, person)) {
    if (!aboAnmeldungBeendet(k, "", endpoint)) continue;
    n += Number(schreibe(k.roh, "DELETE FROM konto__push_abo WHERE id = ?", id).changes);
    vergissAboAnmeldung(k, "", endpoint);
  }
  return n;
}

/** Rückmeldung des Push-Dienstes für ein Konto-Abo: zugestellt (Zeit merken) oder Gerät weg (löschen). Wirft nie. */
export function kontoAboErgebnis(db: DatabaseSync, id: string, ergebnis: "ok" | "weg", env: Umgebung = process.env): void {
  try {
    const k = kontoPushKontext(db, env);
    if (!k) return;
    if (ergebnis === "ok") schreibe(k.roh, "UPDATE konto__push_abo SET last_ok_at = ? WHERE id = ?", new Date().toISOString(), id);
    else schreibe(k.roh, "DELETE FROM konto__push_abo WHERE id = ?", id);
  } catch (fehler) {
    console.error(`[push] Konto-Abo nicht aktualisiert: ${(fehler as Error).message}`);
  }
}

/**
 * Aufräumlauf (purgePush, täglich): Abos ohne Zustellung seit 120 Tagen, Abos gesperrter Personen, Abos vor der Abmelde-Marke und Abos mit
 * einem alten Schlüssel (neues KONTO_CODE_GEHEIMNIS; ohne Geheimnis bleiben sie, bis die Frist sie löscht). Hängt am
 * Schema, nicht an KONTO_SITZUNG (wie die Löschkette): Auch nach dem Ausschalten bleibt nichts Veraltetes liegen. Wirft nie. Liefert die Zahl.
 */
export function raeumeKontoAbosAuf(db: DatabaseSync, jetzt = new Date(), env: Umgebung = process.env): number {
  try {
    const k = kontoKontext(db, true, env);
    if (!k) return 0;
    const grenze = new Date(jetzt.getTime() - 120 * TAG).toISOString();
    let n = Number(schreibe(k.roh, "DELETE FROM konto__push_abo WHERE COALESCE(last_ok_at, created_at) < ?", grenze).changes);
    n += Number(schreibe(k.roh, "DELETE FROM konto__push_abo WHERE person_id IN (SELECT id FROM konto__person WHERE state = 'gesperrt')").changes);
    n += Number(schreibe(k.roh, "DELETE FROM konto__push_abo WHERE created_at < (SELECT zeit FROM konto__abmeldung m WHERE m.person_id = konto__push_abo.person_id)").changes);
    n += loescheBeendeteAbos(k, null);
    const kennung = aktuelleSchluesselKennung(env);
    if (kennung) n += Number(schreibe(k.roh, "DELETE FROM konto__push_abo WHERE schluessel <> '' AND schluessel <> ?", kennung).changes);
    return n;
  } catch (fehler) {
    console.error(`[push] Aufräumen der Konto-Abos nicht möglich: ${(fehler as Error).message}`);
    return 0;
  }
}

/**
 * Mitteilung für ein Gerät der Merici-App: Titel mit dem Fach vorn, Ziel als Pfad /<fach>/#/… (der Wurzel-Service-Worker öffnet ihn in der
 * Merici-App), eigenes Thema je Fach. `offen`: offene Hausaufgaben in diesem Fach (für den Zähler am App-Symbol), nur wenn bekannt.
 */
export function kontoMitteilung<T extends { title?: string; body: string; url?: string; tag?: string }>(fach: string, nachricht: T, offen?: number | null): T & { title: string; url: string; fach: string; offen?: number } {
  const name = fachName(fach);
  return {
    ...nachricht,
    title: nachricht.title ? `${name}: ${nachricht.title}` : name,
    url: kontoZiel(fach, nachricht.url),
    ...(nachricht.tag ? { tag: `${fach}-${nachricht.tag}` } : {}),
    fach,
    ...(typeof offen === "number" && offen >= 0 ? { offen } : {}),
  };
}

/**
 * Ziel einer Mitteilung in der Merici-App: Pfade der Fach-Mitteilungen („/#/…“, relativ zum Fach) bekommen /<fach> davor, volle Adressen
 * (PUBLIC_URL des Fachs, endet auf /<fach>) bleiben, wenn sie im Fach liegen, ohne Ziel die Startseite des Fachs.
 */
export function kontoZiel(fach: string, url: string | undefined): string {
  const basis = `/${fach}/`;
  if (!url) return basis;
  if (url.startsWith("/") && !url.startsWith("//")) return `/${fach}${url}`;
  if (url.startsWith("#")) return basis + url;
  try {
    const u = new URL(url);
    if ((u.protocol === "https:" || u.protocol === "http:") && (u.pathname === `/${fach}` || u.pathname.startsWith(basis))) return `${u.pathname === `/${fach}` ? basis : u.pathname}${u.search}${u.hash}`;
  } catch { /* keine Adresse */ }
  return basis;
}

// --- Benachrichtigungen für alle Fächer -----------------------------------------------------------------------------------

export interface BenachrichtigungZeile { art: string; fach: string | null; an: number }

export function benachrichtigungenDerPerson(roh: KontoRoh, personId: string): BenachrichtigungZeile[] {
  return alle<BenachrichtigungZeile>(roh, "SELECT art, fach, an FROM konto__benachrichtigung WHERE person_id = ? ORDER BY art, fach", personId);
}

/**
 * Einstellung setzen: `fach` null = alle Fächer. `wahl` „an“ oder „aus“ legt fest, „wie-alle“ entfernt den Eintrag (beim Eintrag für alle
 * Fächer: zurück zur Einstellung in den Fächern). Die bisherigen Fach-Einstellungen bleiben immer stehen (Rückfallstufe).
 */
export function setzeBenachrichtigung(roh: KontoRoh, personId: string, art: string, fach: string | null, wahl: PushFachWahl, jetzt = new Date().toISOString()): void {
  if (fach !== null && !FACH.test(fach)) throw new Error("Unbekanntes Fach.");
  inTransaktion(roh, () => {
    schreibe(roh, "DELETE FROM konto__benachrichtigung WHERE person_id = ? AND art = ? AND COALESCE(fach, '') = ?", personId, art, fach ?? "");
    if (wahl !== "wie-alle") {
      schreibe(roh, "INSERT INTO konto__benachrichtigung (person_id, art, fach, an, updated_at) VALUES (?, ?, ?, ?, ?)", personId, art, fach, wahl === "an" ? 1 : 0, jetzt);
    }
  });
}

/**
 * Entscheidung der Konto-Ebene für eine Art in diesem Fach: Eintrag dieses Fachs, sonst Eintrag für alle Fächer; undefined, wenn es keinen
 * gibt (dann gilt die Fach-Einstellung) oder die Schicht für dieses Fach nicht läuft. Wirft bei einem Fehler der Datenbank.
 */
export function kontoBenachrichtigung(db: DatabaseSync, userId: string, art: string, env: Umgebung = process.env): boolean | undefined {
  const p = kontoPersonFuerPush(db, userId, env);
  if (!p) return undefined;
  return entscheideBenachrichtigung(benachrichtigungenDerPerson(p.k.roh, p.person), art, p.k.fach);
}

/**
 * Reine Regel (Plan, Ergänzung Nr. 2): Fach, sonst alle Fächer, sonst undefined (Fach-Einstellung, dann Standard der Art: mitteilungen-standard der
 * Schuleinstellung, Paket 17.3, sonst aus; push/store.ts)
 */
export function entscheideBenachrichtigung(zeilen: readonly BenachrichtigungZeile[], art: string, fach: string): boolean | undefined {
  const eigen = zeilen.find((z) => z.art === art && z.fach === fach);
  if (eigen) return eigen.an === 1;
  const alleFaecher = zeilen.find((z) => z.art === art && z.fach === null);
  return alleFaecher ? alleFaecher.an === 1 : undefined;
}

/** Fächer der Person mit Rolle (für die Liste in „Mein Konto“), in fester Reihenfolge */
export function faecherMitRolle(roh: KontoRoh, personId: string, env: Umgebung = process.env): { fach: string; rolle: "teacher" | "student" }[] {
  const sichtbar = fachFilterDerPerson(roh, personId, env);
  return alle<{ fach: string; rolle: string }>(roh, "SELECT fach, rolle FROM konto__zuordnung WHERE person_id = ? ORDER BY fach", personId)
    .filter((z) => sichtbar(z.fach))
    .map((z) => ({ fach: z.fach, rolle: z.rolle === "teacher" ? "teacher" as const : "student" as const }));
}

/**
 * Fächer der Person, in denen die Einstellung für alle Fächer wirkt: nur Fächer mit Konto-Sitzung (KONTO_SITZUNG_FAECHER vom Verteiler). Ein
 * Fach ohne Konto-Sitzung liest konto__benachrichtigung nie (kontoPushKontext ist dort null); es zu zeigen, verspräche etwas, das nicht wirkt.
 */
export function wirksameFaecher(k: KontoKontext, personId: string, env: Umgebung = process.env): { fach: string; rolle: "teacher" | "student" }[] {
  const mitSitzung = new Set([...kontoSitzungFaecherListe(k.fach, env), k.fach]);
  return faecherMitRolle(k.roh, personId, env).filter((f) => mitSitzung.has(f.fach));
}

/**
 * Stand für die Einstellungen: Fach, Fächer der Person mit Rolle (nur solche mit Konto-Sitzung, siehe wirksameFaecher), die übrigen Fächer
 * der Person (`ohneKonto`, dort gilt nur die Einstellung im Fach) und ihre Einträge; null ohne gemeinsames Konto. Wirft bei einem Fehler.
 */
export function kontoBenachrichtigungsLage(db: DatabaseSync, userId: string, env: Umgebung = process.env): { fach: string; faecher: { fach: string; rolle: "teacher" | "student" }[]; ohneKonto: string[]; zeilen: BenachrichtigungZeile[] } | null {
  const p = kontoPersonFuerPush(db, userId, env);
  if (!p) return null;
  const faecher = wirksameFaecher(p.k, p.person, env);
  const ohneKonto = faecherMitRolle(p.k.roh, p.person, env).map((f) => f.fach).filter((f) => !faecher.some((x) => x.fach === f));
  return { fach: p.k.fach, faecher, ohneKonto, zeilen: benachrichtigungenDerPerson(p.k.roh, p.person) };
}

/** Einstellung der Konto-Person einer Fach-Person setzen (siehe setzeBenachrichtigung). false ohne gemeinsames Konto. */
export function setzeBenachrichtigungFuer(db: DatabaseSync, userId: string, art: string, fach: string | null, wahl: PushFachWahl, env: Umgebung = process.env): boolean {
  const p = kontoPersonFuerPush(db, userId, env);
  if (!p) return false;
  if (fach !== null && !wirksameFaecher(p.k, p.person, env).some((f) => f.fach === fach)) throw new Error("Dieses Fach gehört nicht zu deinem Konto.");
  setzeBenachrichtigung(p.k.roh, p.person, art, fach, wahl);
  return true;
}

/** Abweichung eines Fachs aus den Einträgen: „an“, „aus“ oder „wie-alle“ */
export function fachWahl(zeilen: readonly BenachrichtigungZeile[], art: string, fach: string): PushFachWahl {
  const z = zeilen.find((x) => x.art === art && x.fach === fach);
  return z ? (z.an === 1 ? "an" : "aus") : "wie-alle";
}

/** Eintrag für alle Fächer: true, false oder null (nicht festgelegt) */
export function alleWahl(zeilen: readonly BenachrichtigungZeile[], art: string): boolean | null {
  const z = zeilen.find((x) => x.art === art && x.fach === null);
  return z ? z.an === 1 : null;
}

// --- Mitteilungen der Verwaltung ------------------------------------------------------------------------------------------

export type KontoSender = (sub: PushSubscriptionKeys, message: PushMessage, keys: VapidKeys) => Promise<PushOutcome>;

/**
 * Mitteilung der Verwaltung an eine Konto-Person (Paket 17.2: „In Physik wurde Ihnen das Recht Prüfen erteilt.“) auf die Geräte der Merici-App,
 * auf denen das Fach gewählt ist. Dieselben Regeln wie beim Versand eines Fachs: gesperrt heißt keine Mitteilung (und keine Abos mehr), Abos vor der
 * Abmelde-Marke und mit altem Schlüssel fallen weg. Ohne Geheimnis (keine Schlüssel) nichts. Läuft an der Wurzel ohne Warteschlange: Wer Rollen
 * vergibt, arbeitet am Tag, die Ruhezeit der Fach-Mitteilungen gilt hier nicht. Liefert die Zahl der zugestellten Geräte; wirft nie.
 */
export async function sendeKontoMitteilung(
  roh: KontoRoh, personId: string, fach: string, nachricht: { title?: string; body: string; url?: string; tag?: string },
  opt: { env?: Umgebung; send?: KontoSender } = {},
): Promise<number> {
  const env = opt.env ?? process.env;
  try {
    const keys = kontoVapid(env);
    if (!keys || !FACH.test(fach)) return 0;
    const p = eine<{ state: string }>(roh, "SELECT state FROM konto__person WHERE id = ?", personId);
    if (!p) return 0;
    if (p.state === "gesperrt") { schreibe(roh, "DELETE FROM konto__push_abo WHERE person_id = ?", personId); return 0; }
    // die Mitteilung nennt das Fach im Titel
    if (!fachFilterDerPerson(roh, personId, env)(fach)) return 0;
    const marke = eine<{ zeit: string }>(roh, "SELECT zeit FROM konto__abmeldung WHERE person_id = ?", personId);
    if (marke) schreibe(roh, "DELETE FROM konto__push_abo WHERE person_id = ? AND created_at < ?", personId, marke.zeit);
    const kennung = schluesselKennung(keys.publicKey);
    schreibe(roh, "DELETE FROM konto__push_abo WHERE person_id = ? AND schluessel <> '' AND schluessel <> ?", personId, kennung);
    const abos = alle<KontoAboZeile>(roh, `SELECT ${ABO_SPALTEN} FROM konto__push_abo WHERE person_id = ? AND (',' || faecher || ',') LIKE ? ORDER BY created_at`, personId, imText(fach));
    const send = opt.send ?? sendPush;
    const message = kontoMitteilung(fach, nachricht);
    let zugestellt = 0;
    for (const abo of abos) {
      const r = await send(abo, message, keys);
      if (r.ok) { zugestellt += 1; schreibe(roh, "UPDATE konto__push_abo SET last_ok_at = ? WHERE id = ?", new Date().toISOString(), abo.id); }
      else if (r.gone) schreibe(roh, "DELETE FROM konto__push_abo WHERE id = ?", abo.id);
    }
    return zugestellt;
  } catch (fehler) {
    console.error(`[push] Mitteilung der Verwaltung nicht gesendet: ${(fehler as Error).message}`);
    return 0;
  }
}
