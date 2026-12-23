// Anmeldecodes der Konto-Person (Plan einheitliche Anmeldung, Paket 15 neu gefasst am 15.12.2026). Nur im gemeinsamen Container mit
// laufender Konto-Schicht und KONTO_SITZUNG=an im ausstellenden Fach; sonst gibt es nur die Codes je Fach (login-codes.ts) wie bisher.
//
//   - Der Code gehört zur Konto-Person, nicht zum Fach. Er öffnet alle Fächer, in denen die Person als Kind zugeordnet ist, und legt nie
//     eine Zuordnung oder Fach-Person an. Er meldet nur mit der Rolle Kind an.
//   - Ausstellen darf jede Lehrkraft, die das Kind in einer eigenen Klasse hat (Prüfung im Fach, requireClassAccess). Je Kind und
//     ausstellender Lehrkraft (Fach und users.id) höchstens ein gültiger Code: „Neu ausstellen“ zieht nur den eigenen vorherigen zurück.
//     Codes verschiedener Lehrkräfte und Fächer gelten nebeneinander.
//   - Zurückziehen: die Lehrkraft nur ihre eigenen, Plattform-Admins alle einer Person (mit Audit), Sperre und Löschkette alle. Plattform-Admins
//     und Sperre ziehen auch die offenen alten Codes je Fach der Fach-Personen zurück (sie öffnen seit Nr. 6 ebenfalls alle Fächer). Mit dem
//     Zurückziehen enden die Konto-Sitzungen aus diesem Code sofort und die Fach-Sitzungen daraus beim nächsten Laden (konto__code_sitzung).
//     „Abmelden überall“ beendet nur Sitzungen, die Codes bleiben gültig.
//   - Die Lehrkraft sieht zu einem Kind nur ihren eigenen Code und die Zahl und Fächer der weiteren gültigen Codes, nie, wer sie ausgestellt hat.
//   - Ablauf am Ende des Schuljahres (31.07., Berlin); in den letzten vier Wochen davor ausgestellt: Ende des folgenden Schuljahres.
//   - Gespeichert sind nur der HMAC und der verschlüsselte Code für den Nachdruck. Das Geheimnis dazu kommt aus der Umgebung
//     (KONTO_CODE_GEHEIMNIS, für alle Fächer gleich, schalter.ts), nie aus der Datenbank: Eine Kopie von merici.sqlite allein öffnet keinen Code.
//     Ohne Geheimnis gibt es keine Codes für alle Fächer (KontoKontext.codeGeheimnis null). Ein neues Geheimnis (auch ein neues gemeinsames
//     SESSION_SECRET, aus dem es abgeleitet wird) macht alle ausgegebenen Karten ungültig; Rückweg und Export der Konten nehmen die Codes nicht mit.
//   - Verlässt ein Kind die Klasse, sieht die ausstellende Lehrkraft ihren Code dort nicht mehr und kann ihn nicht zurückziehen; das kann dann
//     nur ein Plattform-Admin (Sperre und Löschkette ziehen ihn ohnehin zurück). Ausstellen können Plattform-Admins nur über die Klassenseite.
//   - Nur Kinder: Eine Person mit einer Lehrkraft-Zuordnung bekommt keinen Code, ein Code löst für sie nicht ein, und eine Code-Sitzung endet,
//     sobald sie eine bekommt (Zusammenführen mit Rollen-Ausnahme zieht zudem alle Codes zurück).
//
// Ohne Laufzeit-Import von @app (nur node:sqlite und die Konto-Module). Fach-Tabellen: nur users über die Fach-Verbindung.

import crypto from "node:crypto";
import { berlinDate, berlinEndOfDay, codeHash, decryptCodeFor, encryptCodeFor, formatCode, generateCode, LONG_CODE_LENGTH } from "../code-format.ts";
import { kontoAudit } from "./audit.ts";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { KETTE, personDerFachPerson, zielPerson } from "./personen.ts";
import type { KontoKontext } from "./sitzung.ts";
import { fachFilterDerPerson } from "./sichtbare-faecher.ts";

/** Zweck für HMAC und Verschlüsselung (getrennt von den Codes je Fach „login-code“ und den Einladungen „invitation“) */
export const KONTO_CODE_ZWECK = "konto-login-code";
/** Dauer einer Anmeldung per Code (fest, ohne Verlängerung), wie bei den Codes je Fach */
export const KONTO_CODE_SITZUNG_STUNDEN = 12;
/** In den letzten vier Wochen vor dem Ende des Schuljahres ausgestellt: gilt bis zum Ende des folgenden */
export const KONTO_CODE_VORLAUF_TAGE = 28;
/** Erledigte Codes (abgelaufen oder zurückgezogen) verschwinden nach so vielen Tagen */
const AUFBEWAHRUNG_TAGE = 7;
const TAG = 24 * 60 * 60 * 1000;

/** Ablauf eines heute ausgestellten Codes: 31.07. 23:59:59 Uhr Berlin, in den letzten vier Wochen davor der 31.07. des Folgejahres */
export function kontoCodeAblauf(jetzt: Date): Date {
  let jahr = berlinDate(jetzt).year;
  let ende = berlinEndOfDay(jahr, 7, 31);
  if (ende.getTime() < jetzt.getTime()) ende = berlinEndOfDay(++jahr, 7, 31);
  if (ende.getTime() - jetzt.getTime() < KONTO_CODE_VORLAUF_TAGE * TAG) ende = berlinEndOfDay(++jahr, 7, 31);
  return ende;
}

function geheimnis(k: Pick<KontoKontext, "codeGeheimnis">): string {
  if (!k.codeGeheimnis) throw new Error("KONTO_CODE_GEHEIMNIS fehlt");
  return k.codeGeheimnis;
}

/** Hat die (Ziel-)Person irgendeine Zuordnung als Lehrkraft? Dann gibt es für sie keine Codes (ein Code meldet nur als Kind an). */
export function hatLehrkraftZuordnung(roh: KontoRoh, personId: string): boolean {
  return !!eine(roh, `${KETTE} SELECT 1 AS x FROM konto__zuordnung WHERE rolle = 'teacher' AND person_id IN (SELECT id FROM kette) LIMIT 1`, personId);
}

interface CodeZeile {
  id: string;
  code_hash: string;
  code_enc: string | null;
  person_id: string;
  ausgestellt_fach: string;
  ausgestellt_von: string;
  ausgestellt_am: string;
  laeuft_ab: string;
  zurueckgezogen_am: string | null;
  zuletzt_genutzt: string | null;
}

const GUELTIG = "zurueckgezogen_am IS NULL AND laeuft_ab > ?";

/**
 * Die Konto-Person eines Kindes dieses Fachs, wenn ein Code möglich ist: Zuordnung mit Rolle Kind und Fach-Zeile mit Rolle Kind. Sonst null
 * (keine Zuordnung, Lehrkraft, Fach-Zeile fehlt).
 */
export function kindPerson(k: KontoKontext, kindUserId: string): string | null {
  const z = eine<{ rolle: string }>(k.roh, "SELECT rolle FROM konto__zuordnung WHERE fach = ? AND user_id = ?", k.fach, kindUserId);
  if (z?.rolle !== "student") return null;
  const user = k.db.prepare("SELECT role FROM users WHERE id = ?").get(kindUserId) as { role: string } | undefined;
  if (user?.role !== "student") return null;
  const person = personDerFachPerson(k.roh, k.fach, kindUserId);
  return person && !hatLehrkraftZuordnung(k.roh, person) ? person : null;
}

/** Zieht Codes zurück und beendet ihre Konto-Sitzungen (in der Transaktion des Aufrufers); Zahl der zurückgezogenen */
function zieheZurueckIntern(roh: KontoRoh, ids: readonly string[], jetzt: string): number {
  let zahl = 0;
  for (const id of ids) {
    zahl += Number(schreibe(roh, "UPDATE konto__login_code SET zurueckgezogen_am = ? WHERE id = ? AND zurueckgezogen_am IS NULL", jetzt, id).changes);
    schreibe(roh, "DELETE FROM konto__sitzung WHERE code_id = ?", id);
  }
  return zahl;
}

/**
 * Seit wann es in diesem Fach Codes für alle Fächer gibt (erster Aufruf der Code-Routen mit Konto-Sitzung und Geheimnis, konto__meta
 * „codes_alle_faecher_seit:<fach>“). Codes nur für dieses Fach, die vorher ausgestellt wurden, sind „alte“ Codes (Plan Nr. 6) und werden
 * beim Nachdruck oder „neu ausstellen“ durch einen Code für alle Fächer ersetzt. Später ausgestellte hat die Lehrkraft bewusst „nur in
 * diesem Fach“ gewählt: Sie bleiben, wie sie sind. Nicht im Export der Konten (die Codes für alle Fächer auch nicht).
 */
export function kontoCodesSeit(k: KontoKontext, jetzt = new Date()): string {
  const key = `codes_alle_faecher_seit:${k.fach}`;
  schreibe(k.roh, "INSERT OR IGNORE INTO konto__meta (key, value) VALUES (?, ?)", key, jetzt.toISOString());
  return eine<{ value: string }>(k.roh, "SELECT value FROM konto__meta WHERE key = ?", key)!.value;
}

/** Verweis auf einen alten Code je Fach (login_codes.id) in konto__sitzung.fach_code und konto__code_sitzung.fach_code */
export const fachCodeVerweis = (fach: string, loginCodeId: string) => `${fach}:${loginCodeId}`;

/**
 * Alte Codes je Fach wurden im Fach zurückgezogen (oder durch einen neuen ersetzt): Die Konto-Sitzungen daraus enden sofort, die Fach-Sitzungen
 * daraus (in allen Fächern, auch im eigenen) beim nächsten Laden. Zahl der beendeten Konto-Sitzungen.
 */
export function beendeFachCodeSitzungen(k: KontoKontext, loginCodeIds: readonly string[]): number {
  if (!loginCodeIds.length) return 0;
  return inTransaktion(k.roh, () => beendeFachCodeVerweise(k.roh, loginCodeIds.map((id) => fachCodeVerweis(k.fach, id))));
}

/** Konto-Sitzungen aus diesen alten Fach-Codes beenden, ihre Fach-Sitzungen verwerfen (in der Transaktion des Aufrufers) */
function beendeFachCodeVerweise(roh: KontoRoh, verweise: readonly string[]): number {
  let zahl = 0;
  for (const verweis of verweise) {
    zahl += Number(schreibe(roh, "DELETE FROM konto__sitzung WHERE fach_code = ?", verweis).changes);
    schreibe(roh, "UPDATE konto__code_sitzung SET verworfen = 1 WHERE fach_code = ?", verweis);
  }
  return zahl;
}

const FACH_NAME = /^[a-z]{2,20}$/;
const q = (n: string) => `"${n.replaceAll('"', '""')}"`;

/** Gibt es die Tabelle der Codes je Fach mit den gebrauchten Spalten? (Gesamtdateien aus älteren Ständen oder Werkzeugen haben sie nicht immer) */
function fachCodeTabelleDa(roh: KontoRoh, tabelle: string): boolean {
  const spalten = new Set(alle<{ name: string }>(roh, `PRAGMA table_info(${q(tabelle)})`).map((c) => c.name));
  return ["id", "student_id", "expires_at", "used_at", "revoked_at"].every((n) => spalten.has(n));
}

/**
 * Offene alte Codes je Fach (<fach>__login_codes, noch nicht benutzt, nicht zurückgezogen) aller Fach-Personen dieser Person (samt den in sie
 * zusammengeführten). Seit Nr. 6 öffnet ein solcher Code einer zugeordneten Person eine Konto-Sitzung für alle Fächer: Sperre und Rückzug
 * durch Plattform-Admins ziehen sie deshalb mit zurück. `nurGueltig`: nur noch nicht abgelaufene (für die Zahl in der Verwaltung).
 * Liest die Fach-Tabellen der Gesamtdatei direkt (wie konten-abmeldungen-anwenden), nur in Fächern, die eine solche Tabelle haben.
 */
function offeneFachCodes(roh: KontoRoh, ziel: string, nurGueltig: string | null): { fach: string; id: string }[] {
  const aus: { fach: string; id: string }[] = [];
  const zeilen = alle<{ fach: string; user_id: string }>(roh, `${KETTE} SELECT fach, user_id FROM konto__zuordnung WHERE person_id IN (SELECT id FROM kette) ORDER BY fach`, ziel);
  for (const z of zeilen) {
    const tabelle = `${z.fach}__login_codes`;
    if (!FACH_NAME.test(z.fach) || !fachCodeTabelleDa(roh, tabelle)) continue;
    const ids = nurGueltig
      ? alle<{ id: string }>(roh, `SELECT id FROM ${q(tabelle)} WHERE student_id = ? AND used_at IS NULL AND revoked_at IS NULL AND expires_at > ?`, z.user_id, nurGueltig)
      : alle<{ id: string }>(roh, `SELECT id FROM ${q(tabelle)} WHERE student_id = ? AND used_at IS NULL AND revoked_at IS NULL`, z.user_id);
    for (const r of ids) aus.push({ fach: z.fach, id: r.id });
  }
  return aus;
}

/** Alte Codes je Fach dieser Person zurückziehen samt den Sitzungen daraus (in der Transaktion des Aufrufers); Zahl der noch gültigen darunter */
function zieheFachCodesZurueck(roh: KontoRoh, ziel: string, jetzt: string): number {
  const gueltig = new Set(offeneFachCodes(roh, ziel, jetzt).map((c) => fachCodeVerweis(c.fach, c.id)));
  const verweise: string[] = [];
  for (const c of offeneFachCodes(roh, ziel, null)) {
    schreibe(roh, `UPDATE ${q(`${c.fach}__login_codes`)} SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL`, jetzt, c.id);
    verweise.push(fachCodeVerweis(c.fach, c.id));
  }
  beendeFachCodeVerweise(roh, verweise);
  return verweise.filter((v) => gueltig.has(v)).length;
}

export interface AusgestellterKontoCode {
  id: string;
  kindUserId: string;
  /** in Vierergruppen */
  code: string;
  laeuftAb: string;
}

/**
 * Stellt einem Kind dieses Fachs einen Code aus (Lehrkraft `lehrkraftUserId` in diesem Fach). Ein noch gültiger eigener Code dieser Lehrkraft
 * für dasselbe Kind wird zurückgezogen (samt seinen Sitzungen), fremde Codes bleiben. Null, wenn das Kind keine Zuordnung als Kind hat.
 * Eigene Transaktion: nicht innerhalb einer anderen aufrufen.
 */
export function stelleKontoCodeAus(k: KontoKontext, kindUserId: string, lehrkraftUserId: string, jetzt = new Date()): AusgestellterKontoCode | null {
  const person = kindPerson(k, kindUserId);
  if (!person) return null;
  const geheim = geheimnis(k);
  const iso = jetzt.toISOString();
  const laeuftAb = kontoCodeAblauf(jetzt).toISOString();
  return inTransaktion(k.roh, () => {
    const eigene = alle<{ id: string }>(
      k.roh,
      "SELECT id FROM konto__login_code WHERE person_id = ? AND ausgestellt_fach = ? AND ausgestellt_von = ? AND zurueckgezogen_am IS NULL",
      person, k.fach, lehrkraftUserId,
    ).map((r) => r.id);
    zieheZurueckIntern(k.roh, eigene, iso);
    for (;;) {
      const code = generateCode(LONG_CODE_LENGTH);
      const hash = codeHash(geheim, code, KONTO_CODE_ZWECK);
      if (eine(k.roh, "SELECT 1 AS x FROM konto__login_code WHERE code_hash = ?", hash)) continue; // äußerst selten
      const id = crypto.randomUUID();
      schreibe(
        k.roh,
        `INSERT INTO konto__login_code (id, code_hash, code_enc, person_id, ausgestellt_fach, ausgestellt_von, ausgestellt_am, laeuft_ab)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        id, hash, encryptCodeFor(geheim, KONTO_CODE_ZWECK, code), person, k.fach, lehrkraftUserId, iso, laeuftAb,
      );
      // ohne handelnde Person: Codes ausstellen gehört zum Unterricht und steht deshalb nicht im Änderungsprotokoll (AUDIT_UNTERRICHT)
      kontoAudit(k.roh, "code-ausgestellt", person, { fach: k.fach, zahl: 1, zeit: iso });
      return { id, kindUserId, code: formatCode(code), laeuftAb };
    }
  });
}

export interface KontoCodeKind {
  /** ein Code ist möglich (Zuordnung als Kind) */
  moeglich: boolean;
  /** der eigene gültige Code dieser Lehrkraft */
  eigener: { id: string; ausgestelltAm: string; laeuftAb: string; zuletztGenutzt: string | null; anzeigbar: boolean } | null;
  /** weitere gültige Codes anderer Lehrkräfte (oder derselben Lehrkraft aus einem anderen Fach): nur Zahl und Fächer, nie wer */
  weitere: { anzahl: number; faecher: string[] };
}

/** Sicht der Lehrkraft auf die Codes der Kinder ihrer Klasse (Schlüssel: users.id des Kindes in diesem Fach) */
export function kontoCodesDerKinder(k: KontoKontext, lehrkraftUserId: string, kindUserIds: readonly string[], jetzt = new Date()): Map<string, KontoCodeKind> {
  const iso = jetzt.toISOString();
  const aus = new Map<string, KontoCodeKind>();
  const sichtbar = fachFilterDerPerson(k.roh, personDerFachPerson(k.roh, k.fach, lehrkraftUserId));
  for (const kind of kindUserIds) {
    const person = kindPerson(k, kind);
    if (!person) { aus.set(kind, { moeglich: false, eigener: null, weitere: { anzahl: 0, faecher: [] } }); continue; }
    const codes = alle<CodeZeile>(k.roh, `SELECT * FROM konto__login_code WHERE person_id = ? AND ${GUELTIG} ORDER BY ausgestellt_am DESC`, person, iso);
    const eigen = codes.find((c) => c.ausgestellt_fach === k.fach && c.ausgestellt_von === lehrkraftUserId) ?? null;
    const andere = codes.filter((c) => c !== eigen && sichtbar(c.ausgestellt_fach));
    aus.set(kind, {
      moeglich: true,
      eigener: eigen && { id: eigen.id, ausgestelltAm: eigen.ausgestellt_am, laeuftAb: eigen.laeuft_ab, zuletztGenutzt: eigen.zuletzt_genutzt, anzeigbar: eigen.code_enc !== null },
      weitere: { anzahl: andere.length, faecher: [...new Set(andere.map((c) => c.ausgestellt_fach))].sort() },
    });
  }
  return aus;
}

/** Personen der Kinder (Ziel-Person zu users.id), nur Kinder, für die ein Code möglich ist */
function personenDerKinder(k: KontoKontext, kindUserIds: readonly string[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const kind of kindUserIds) {
    const p = kindPerson(k, kind);
    if (p && !m.has(p)) m.set(p, kind);
  }
  return m;
}

/** Eigene gültige Codes dieser Lehrkraft für die genannten Kinder (ohne ids: alle eigenen) */
function eigeneCodes(k: KontoKontext, lehrkraftUserId: string, kindUserIds: readonly string[], ids: readonly string[] | undefined, iso: string): { zeile: CodeZeile; kind: string }[] {
  const personen = personenDerKinder(k, kindUserIds);
  const gewollt = ids ? new Set(ids) : null;
  return alle<CodeZeile>(k.roh, `SELECT * FROM konto__login_code WHERE ausgestellt_fach = ? AND ausgestellt_von = ? AND ${GUELTIG} ORDER BY ausgestellt_am`, k.fach, lehrkraftUserId, iso)
    .filter((z) => personen.has(zielPerson(k.roh, z.person_id)) && (!gewollt || gewollt.has(z.id)))
    .map((zeile) => ({ zeile, kind: personen.get(zielPerson(k.roh, zeile.person_id))! }));
}

/** Eigene gültige Codes erneut anzeigen (Nachdruck); Codes ohne lesbare Ablage zählen in `fehlen` */
export function zeigeEigeneKontoCodes(k: KontoKontext, lehrkraftUserId: string, kindUserIds: readonly string[], ids?: readonly string[], jetzt = new Date()): { codes: AusgestellterKontoCode[]; fehlen: number } {
  const geheim = geheimnis(k);
  const codes: AusgestellterKontoCode[] = [];
  let fehlen = 0;
  for (const { zeile, kind } of eigeneCodes(k, lehrkraftUserId, kindUserIds, ids, jetzt.toISOString())) {
    const code = decryptCodeFor(geheim, KONTO_CODE_ZWECK, zeile.code_enc, zeile.code_hash);
    if (!code) { fehlen++; continue; }
    codes.push({ id: zeile.id, kindUserId: kind, code: formatCode(code), laeuftAb: zeile.laeuft_ab });
  }
  return { codes, fehlen };
}

/** Eigene gültige Codes dieser Lehrkraft für Kinder der Klasse zurückziehen (ohne ids: alle eigenen); fremde Codes bleiben immer. Zahl. */
export function zieheEigeneKontoCodesZurueck(k: KontoKontext, lehrkraftUserId: string, kindUserIds: readonly string[], ids?: readonly string[], jetzt = new Date()): number {
  const iso = jetzt.toISOString();
  return inTransaktion(k.roh, () => {
    const treffer = eigeneCodes(k, lehrkraftUserId, kindUserIds, ids, iso).map((t) => t.zeile.id);
    return zieheZurueckIntern(k.roh, treffer, iso);
  });
}

/** Der eigene gültige Code dieser Lehrkraft mit dieser id (für „neu ausstellen“): users.id des Kindes oder null */
export function kindDesEigenenKontoCodes(k: KontoKontext, lehrkraftUserId: string, kindUserIds: readonly string[], id: string, jetzt = new Date()): string | null {
  return eigeneCodes(k, lehrkraftUserId, kindUserIds, [id], jetzt.toISOString())[0]?.kind ?? null;
}

/**
 * Alle gültigen Codes einer Person zurückziehen (Plattform-Admins, Sperre), samt den Konto-Sitzungen daraus: die Codes für alle Fächer und
 * die offenen alten Codes je Fach ihrer Fach-Personen (die seit Nr. 6 ebenfalls eine Konto-Sitzung öffnen; sonst gäbe ein alter Dauercode
 * nach dem Entsperren sofort wieder Zugang zu allen Fächern). Läuft in der Transaktion des Aufrufers. `audit`: Eintrag „codes-zurueckgezogen“
 * mit der Zahl der noch gültigen (nur wenn es welche gab), `handelnd` ist darin die Person, die zurückzieht.
 */
export function zieheAlleKontoCodesZurueck(roh: KontoRoh, personId: string, opt: { jetzt?: string; audit?: boolean; handelnd?: string | null } = {}): number {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  const ziel = zielPerson(roh, personId);
  const ids = alle<{ id: string }>(roh, `${KETTE} SELECT id FROM konto__login_code WHERE zurueckgezogen_am IS NULL AND person_id IN (SELECT id FROM kette)`, ziel)
    .map((r) => r.id);
  const zahl = zieheZurueckIntern(roh, ids, jetzt) + zieheFachCodesZurueck(roh, ziel, jetzt);
  if (zahl && opt.audit) kontoAudit(roh, "codes-zurueckgezogen", ziel, { zahl, zeit: jetzt, von: opt.handelnd });
  return zahl;
}

/** Zahl der gültigen Codes einer Person (für die Verwaltung der Plattform-Admins): für alle Fächer und alte je Fach, was „Codes zurückziehen“ trifft */
export function gueltigeKontoCodes(roh: KontoRoh, personId: string, jetzt = new Date().toISOString()): number {
  const ziel = zielPerson(roh, personId);
  const konto = eine<{ n: number }>(roh, `${KETTE} SELECT count(*) AS n FROM konto__login_code WHERE person_id IN (SELECT id FROM kette) AND ${GUELTIG}`, ziel, jetzt)!.n;
  return konto + offeneFachCodes(roh, ziel, jetzt).length;
}

export interface EingeloesterKontoCode {
  codeId: string;
  personId: string;
  laeuftAb: string;
}

/**
 * Löst einen Code ein (Code schon normalisiert, ohne Bindestriche). Null: unbekannt, zurückgezogen, abgelaufen, Person gesperrt oder ohne
 * eine Zuordnung als Kind. Setzt zuletzt_genutzt (mit `vermerken: false` nicht: dann der Aufrufer nach der Anmeldung über vermerkeKontoCodeNutzung).
 * Der Code bleibt gültig (er gilt immer wieder bis zum Ablauf).
 */
export function loeseKontoCodeEin(k: KontoKontext, code: string, jetzt = new Date(), opt: { vermerken?: boolean } = {}): EingeloesterKontoCode | null {
  const roh = k.roh;
  const zeile = eine<CodeZeile>(roh, "SELECT * FROM konto__login_code WHERE code_hash = ?", codeHash(geheimnis(k), code, KONTO_CODE_ZWECK));
  if (!zeile || zeile.zurueckgezogen_am || Date.parse(zeile.laeuft_ab) <= jetzt.getTime()) return null;
  const person = zielPerson(roh, zeile.person_id);
  const p = eine<{ state: string }>(roh, "SELECT state FROM konto__person WHERE id = ?", person);
  if (!p || p.state === "gesperrt") return null;
  if (!eine(roh, `${KETTE} SELECT 1 AS x FROM konto__zuordnung WHERE rolle = 'student' AND person_id IN (SELECT id FROM kette) LIMIT 1`, person)) return null;
  if (hatLehrkraftZuordnung(roh, person)) return null;
  if (opt.vermerken !== false) vermerkeKontoCodeNutzung(k, zeile.id, jetzt);
  return { codeId: zeile.id, personId: person, laeuftAb: zeile.laeuft_ab };
}

/** Setzt zuletzt_genutzt eines Codes (für den Rückfall erst nach der gelungenen Anmeldung, sonst zeigte die Statistik eine Nutzung ohne Anmeldung) */
export function vermerkeKontoCodeNutzung(k: KontoKontext, codeId: string, jetzt = new Date()) {
  schreibe(k.roh, "UPDATE konto__login_code SET zuletzt_genutzt = ? WHERE id = ?", jetzt.toISOString(), codeId);
}

/** Gilt dieser Code noch (nicht zurückgezogen, nicht abgelaufen, nicht gelöscht)? */
export function kontoCodeGueltig(roh: KontoRoh, codeId: string, jetzt = Date.now()): boolean {
  const z = eine<{ zurueckgezogen_am: string | null; laeuft_ab: string }>(roh, "SELECT zurueckgezogen_am, laeuft_ab FROM konto__login_code WHERE id = ?", codeId);
  return !!z && !z.zurueckgezogen_am && Date.parse(z.laeuft_ab) > jetzt;
}

/**
 * Fach-Person dieser Person im Fach für eine Code-Sitzung: nur mit Zuordnung als Kind und Fach-Zeile mit Rolle Kind. Keine Frische der
 * Zuordnung: Der Code selbst ist die Berechtigung (Ablauf, Zurückziehen, Sperre). Null: kein Zugang in diesem Fach.
 */
export function codeFachPerson(k: KontoKontext, personId: string): string | null {
  if (hatLehrkraftZuordnung(k.roh, personId)) return null;
  const zeilen = alle<{ user_id: string }>(
    k.roh, `${KETTE} SELECT user_id FROM konto__zuordnung WHERE fach = ? AND rolle = 'student' AND person_id IN (SELECT id FROM kette)`, personId, k.fach,
  );
  for (const z of zeilen) {
    const user = k.db.prepare("SELECT id, role FROM users WHERE id = ?").get(z.user_id) as { id: string; role: string } | undefined;
    if (user?.role === "student") return user.id;
  }
  return null;
}

/** Hält fest, dass diese Fach-Sitzung aus einer Code-Anmeldung stammt (damit sie mit dem Zurückziehen des Codes endet) */
export function merkeCodeFachSitzung(k: KontoKontext, fachIdHash: string, codeId: string | null, bis: string, fachCode: string | null = null) {
  schreibe(
    k.roh, "INSERT OR REPLACE INTO konto__code_sitzung (fach, id_hash, code_id, expires_at, fach_code, verworfen) VALUES (?, ?, ?, ?, ?, 0)",
    k.fach, fachIdHash, codeId, bis, fachCode,
  );
}

/**
 * Stammt diese Fach-Sitzung aus einem Code, der nicht mehr gilt (zurückgezogen, gelöscht, alter Fach-Code zurückgezogen), oder hat die Person
 * inzwischen eine Lehrkraft-Zuordnung (`person`: Konto-Person der Fach-Zeile, ein Code meldet nur als Kind an)?
 */
export function codeFachSitzungVerworfen(k: KontoKontext, fachIdHash: string, person: string | null = null): boolean {
  const z = eine<{ code_id: string | null; verworfen: number; zurueckgezogen_am: string | null; vorhanden: string | null }>(
    k.roh,
    `SELECT s.code_id, s.verworfen, c.zurueckgezogen_am, c.id AS vorhanden FROM konto__code_sitzung s LEFT JOIN konto__login_code c ON c.id = s.code_id
     WHERE s.fach = ? AND s.id_hash = ?`,
    k.fach, fachIdHash,
  );
  if (!z) return false;
  if (z.verworfen === 1) return true;
  if (person && hatLehrkraftZuordnung(k.roh, person)) return true;
  if (z.code_id === null) return false;
  return !z.vorhanden || z.zurueckgezogen_am !== null;
}

/** Aufräumen: abgelaufene Einträge der Code-Sitzungen, erledigte Codes nach einer Woche. Zahl der gelöschten Codes. */
export function raeumeKontoCodesAuf(roh: KontoRoh, jetzt = new Date()): number {
  const iso = jetzt.toISOString();
  const grenze = new Date(jetzt.getTime() - AUFBEWAHRUNG_TAGE * TAG).toISOString();
  schreibe(roh, "DELETE FROM konto__code_sitzung WHERE expires_at <= ?", iso);
  return Number(schreibe(roh, "DELETE FROM konto__login_code WHERE laeuft_ab <= ? OR zurueckgezogen_am <= ?", grenze, grenze).changes);
}
