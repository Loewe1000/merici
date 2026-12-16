// Konto-Sitzung (Plan einheitliche Anmeldung, 2.3): Cookie __Host-mer_session, Tabelle konto__sitzung. Der IServ-Login über den
// Umgebungsanbieter stellt eine aus (kein Hochstufen alter Fach-Cookies), seit Paket 15 auch die Anmeldung per Code einer Person mit Zuordnung
// als Kind (Code-Sitzung: fest, höchstens 12 Stunden, nur Rolle Kind, in jedem Fach mit Zuordnung ohne Frische, endet mit dem Zurückziehen
// des Codes). Einladung, lokaler Admin und Demo löschen nur die alte.
//
// Entscheidung je Anfrage (entscheideZugang, Tabelle 2.3 Nr. 1a):
//
//   Konto-Sitzung | Fach-Cookie gültig, Fach-Zeile gehört zu                    | Es gilt
//   ja            | derselben Konto-Person                                       | Fach-Cookie (Vorrang, nur Sperre und Marke, keine Frische)
//   ja            | einer anderen Konto-Person                                   | Konto-Sitzung, Fach-Cookie ignorieren und löschen
//   ja            | keiner Konto-Person, Fach-Zeile älter als die Konto-Sitzung  | Konto-Sitzung, Fach-Cookie ignorieren und löschen
//   ja            | keiner Konto-Person, Fach-Zeile jünger                       | Fach-Cookie
//   nein          | beliebig                                                     | Fach-Cookie wie heute, außer seine Konto-Sitzung ist beendet
//
// Jede Fach-Sitzung merkt sich ihre Konto-Sitzung (Paket 19, konto/leerlauf.ts): Endet diese (Abmelden, Leerlauf, Ablauf), gilt die Fach-Sitzung nicht
// mehr. Mit KONTO_LEERLAUF_MINUTEN endet die Anmeldung in einem Browser ohne Haken nach dieser Zeit ohne Eingabe; die Prüfung steht vor jeder
// gleitenden Verlängerung.
//
// Gesperrt und die Abmelde-Marke gelten auf dem Fach-Cookie-Pfad wie auf dem Konto-Pfad und unabhängig vom Schalter KONTO_SITZUNG (ein
// Ausschalten hebt keine Sperre auf). Die Konto-Sitzung selbst nimmt ein Fach nur mit eigenem KONTO_SITZUNG=an an. Zugang über die
// Konto-Sitzung ohne Fach-Cookie braucht eine frische Zuordnung (claims_stand): ohne sie gilt die Person im Fach als nicht angemeldet
// (die stille Anmeldung dafür kommt mit Paket 7).
//
// Ohne Laufzeit-Import von @app (nur node:sqlite, hono und die Konto-Module). Fach-Tabellen: nur users (über die Fach-Verbindung).

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { HttpError } from "../errors.ts";
import { GESPERRT_TEXT } from "../../src/shared/anmelde-hinweise.ts";
import { istDatenbankBesetzt } from "../db-besetzt.ts";
import { eine, inTransaktion, kontoFach, kontoRoh, kontoSchemaDa, schreibe, type KontoRoh } from "./db.ts";
import { abmeldeMarke } from "./operationen.ts";
import { codeFachPerson, codeFachSitzungVerworfen, hatLehrkraftZuordnung, kontoCodeGueltig, KONTO_CODE_SITZUNG_STUNDEN, raeumeKontoCodesAuf } from "./codes.ts";
import { personDerFachPerson, zielPerson } from "./personen.ts";
import {
  beendeFachAbos, beendeKontoSitzung, beginneFachFrist, beginneKontoFrist, fachSitzungZustand, geraetAus, leerlaufInDieserAnfrage, leerlaufVorbei,
  liesFachSitzung, loescheLeerlaufHinweis, merkeLeerlauf, merkeVorgaenger, raeumeLeerlaufAuf, uebernehmeAbos, verknuepfeFachSitzung, type Geraet,
} from "./leerlauf.ts";
import { FACH_COOKIES, kontoCodeGeheimnis, kontoCookieName, kontoLeerlaufMinuten, kontoSchichtAktiv, kontoSitzungAn, kontoSitzungTage } from "./schalter.ts";

const TAG = 24 * 60 * 60 * 1000;
/** Frische der Zuordnung ohne Fach-Cookie (Plan 2.3 Nr. 2, Vorschlag, Frage 16): Kinder 7 Tage, Lehrkräfte und Admins 1 Tag */
export const FRISCHE_TAGE = 7;
export const FRISCHE_TAGE_LEHRKRAFT = 1;

type Umgebung = Record<string, string | undefined>;

export interface KontoKontext {
  fach: string;
  db: DatabaseSync;
  roh: KontoRoh;
  secure: boolean;
  /** nimmt dieses Fach Konto-Sitzungen an (KONTO_SITZUNG=an)? */
  sitzungAn: boolean;
  tage: number;
  /** Geheimnis der Codes für alle Fächer (KONTO_CODE_GEHEIMNIS, nie aus der Datenbank) oder null: keine Codes für alle Fächer (Paket 15) */
  codeGeheimnis: string | null;
  /** Leerlauf-Frist in Millisekunden (KONTO_LEERLAUF_MINUTEN), 0: aus, immer 0 ohne KONTO_SITZUNG=an im Fach (Paket 19) */
  leerlaufMs: number;
  env: Umgebung;
}

const schemaDa = new WeakSet<object>();

/**
 * Der Konto-Zusammenhang dieser Verbindung, oder null, wenn die Schicht für dieses Fach nicht läuft (Schalter aus, Einzeldatei, nur ein
 * Fach, Schema fehlt). Null heißt: Verhalten wie vorher. Gibt es das Schema, aber eine Abfrage scheitert, wirft der Aufrufer weiter
 * (Anfrage mit 503, nie ungeprüft durchlassen).
 */
export function kontoKontext(db: DatabaseSync, secure: boolean, env: Umgebung = process.env): KontoKontext | null {
  const fach = kontoFach(db);
  if (!fach || !kontoSchichtAktiv(fach, env)) return null;
  const roh = kontoRoh(db)!;
  if (!schemaDa.has(db)) {
    if (!kontoSchemaDa(roh)) return null;
    schemaDa.add(db);
  }
  const sitzungAn = kontoSitzungAn(fach, env);
  return {
    fach, db, roh, secure, sitzungAn, tage: kontoSitzungTage(env), codeGeheimnis: kontoCodeGeheimnis(env),
    leerlaufMs: sitzungAn ? kontoLeerlaufMinuten(env) * 60_000 : 0, env,
  };
}

const hashId = (id: string) => crypto.createHash("sha256").update(id).digest("hex");

interface SitzungRow {
  id_hash: string; person_id: string; created_at: string; expires_at: string; renewed_at: string; sliding: number; uuid: string | null;
  per_code: number; code_id: string | null; fach_code: string | null; aktiv_am: string | null; geraet: string | null;
}

function schreibeCookie(c: Context, k: Pick<KontoKontext, "secure">, id: string, tage: number) {
  setCookie(c, kontoCookieName(k.secure), id, { httpOnly: true, sameSite: "Lax", secure: k.secure, path: "/", maxAge: Math.round((tage * TAG) / 1000) });
}

function loescheCookie(c: Context, k: Pick<KontoKontext, "secure">) {
  deleteCookie(c, kontoCookieName(k.secure), { path: "/", secure: k.secure });
}

/**
 * Prüfungen der Konto-Schicht (Sperre, Abmelde-Marke, Konto-Sitzung, Entzug) laufen fail-closed: Scheitert eine, bekommt die Anfrage 503
 * und wird nie ungeprüft durchgelassen (Plan 2.3). Schreibkonflikte der Datenbank behandelt app.ts wie überall (503 mit Retry-After).
 */
export function kontoPruefung<T>(f: () => T): T {
  try {
    return f();
  } catch (error) {
    if (error instanceof HttpError || istDatenbankBesetzt(error)) throw error;
    console.error(`[konto] Prüfung der Anmeldung fehlgeschlagen: ${(error as Error).message}`);
    throw new HttpError(503, "Die Anmeldung lässt sich gerade nicht prüfen. Bitte versuch es gleich nochmal.");
  }
}

export type Urteil = "ok" | "gesperrt" | "abgemeldet" | "unbekannt";

/** Darf eine Sitzung, die zu `angelegt` entstand, für diese (Ziel-)Person noch gelten? Sperre und Abmelde-Marke, unabhängig vom Schalter. */
export function sitzungsUrteil(roh: KontoRoh, personId: string, angelegt: string): Urteil {
  const p = eine<{ state: string }>(roh, "SELECT state FROM konto__person WHERE id = ?", personId);
  if (!p) return "unbekannt";
  if (p.state === "gesperrt") return "gesperrt";
  const marke = eine<{ zeit: string }>(roh, "SELECT zeit FROM konto__abmeldung WHERE person_id = ?", personId);
  if (marke && Date.parse(angelegt) < Date.parse(marke.zeit)) return "abgemeldet";
  return "ok";
}

export interface GeladeneKontoSitzung {
  personId: string;
  angelegt: string;
  /** SHA-256 der Sitzungs-ID (Schlüssel in konto__sitzung) */
  idHash: string;
  /** iserv_uuid aus den Claims der Anmeldung, die diese Sitzung ausgestellt hat (unverändert, Groß- und Kleinschreibung wie geliefert), oder null */
  uuid: string | null;
  /** entstanden aus einer Code-Anmeldung (Paket 15): nur Rolle Kind, keine stille Anmeldung, nie Plattform-Admin */
  perCode: boolean;
  /** der Code der Konto-Person, aus dem sie entstand (null: alter Fach-Code oder keine Code-Sitzung) */
  codeId: string | null;
  /** alter Fach-Code, aus dem sie entstand („fach:login_codes.id“), sonst null: endet mit seinem Zurückziehen im Fach */
  fachCode: string | null;
  /** Ablauf der Sitzung (bei Code-Sitzungen fest) */
  ablauf: string;
  /** letzte Eingabe (null: Frist hat noch nicht begonnen oder Schalter aus) und Gerät (Paket 19) */
  aktivAm: string | null;
  geraet: Geraet | null;
}

/** Eine gültige Konto-Sitzung des Browsers (Ziel-Person, Zeitpunkt der Anmeldung, Schlüssel) oder null; räumt ungültige Zeilen und das Cookie auf, beendet sie nach dem Leerlauf, verlängert sonst gleitend (höchstens stündlich) */
export function kontoSitzungDesBrowsers(k: KontoKontext, c: Context, jetzt: number = Date.now()): GeladeneKontoSitzung | null {
  const id = getCookie(c, kontoCookieName(k.secure));
  if (!id || id.length > 200) return null;
  const h = hashId(id);
  const row = eine<SitzungRow>(k.roh, "SELECT * FROM konto__sitzung WHERE id_hash = ?", h);
  const weg = () => {
    schreibe(k.roh, "DELETE FROM konto__sitzung WHERE id_hash = ?", h);
    loescheCookie(c, k);
    return null;
  };
  if (!row) { loescheCookie(c, k); return null; }
  if (Date.parse(row.expires_at) <= jetzt) return weg();
  const personId = zielPerson(k.roh, row.person_id);
  if (sitzungsUrteil(k.roh, personId, row.created_at) !== "ok") return weg();
  // Code zurückgezogen oder abgelaufen: die Sitzung daraus endet (Paket 15)
  if (row.code_id && !kontoCodeGueltig(k.roh, row.code_id, jetzt)) return weg();
  // Ein Code meldet nur als Kind an: Hat die Person inzwischen eine Lehrkraft-Zuordnung (Zusammenführen mit Rollen-Ausnahme), endet die Code-Sitzung
  if (row.per_code === 1 && hatLehrkraftZuordnung(k.roh, personId)) return weg();
  // Leerlauf (Paket 19), vor der gleitenden Verlängerung: wirkt wie „Abmelden“ in diesem Browser, also auch die Cookies aller Fächer weg
  if (leerlaufVorbei(k, row, jetzt)) {
    beendeKontoSitzung(k.roh, h);
    loescheCookie(c, k);
    for (const name of FACH_COOKIES) deleteCookie(c, name, { path: "/", secure: k.secure });
    merkeLeerlauf(c, k);
    return null;
  }
  beginneKontoFrist(k, h, row, jetzt);
  if (row.sliding !== 0 && jetzt - Date.parse(row.renewed_at) > 60 * 60 * 1000) {
    // gleitende Code-Sitzung (Haken oder installierte App, Paket 19): nie länger als der Code
    const codeBis = row.code_id ? eine<{ laeuft_ab: string }>(k.roh, "SELECT laeuft_ab FROM konto__login_code WHERE id = ?", row.code_id)?.laeuft_ab : undefined;
    const bis = Math.min(jetzt + k.tage * TAG, codeBis ? Date.parse(codeBis) : Infinity);
    row.expires_at = new Date(bis).toISOString();
    schreibe(k.roh, "UPDATE konto__sitzung SET expires_at = ?, renewed_at = ? WHERE id_hash = ?", row.expires_at, new Date(jetzt).toISOString(), h);
    schreibeCookie(c, k, id, (bis - jetzt) / TAG);
  }
  return {
    personId, angelegt: row.created_at, idHash: h, uuid: row.uuid, perCode: row.per_code === 1, codeId: row.code_id, fachCode: row.fach_code, ablauf: row.expires_at,
    aktivAm: row.aktiv_am, geraet: geraetAus(row.geraet),
  };
}

/** Fach-Person der Person in diesem Fach, wenn die Zuordnung frisch genug ist (Plan 2.3 Nr. 2), sonst null */
export function frischeFachPerson(k: KontoKontext, personId: string, jetzt: number): string | null {
  const z = eine<{ user_id: string; claims_stand: string | null }>(k.roh, "SELECT user_id, claims_stand FROM konto__zuordnung WHERE person_id = ? AND fach = ?", personId, k.fach);
  if (!z?.claims_stand) return null;
  const user = k.db.prepare("SELECT id, role FROM users WHERE id = ?").get(z.user_id) as { id: string; role: string } | undefined;
  if (!user) return null;
  const frist = (user.role === "teacher" ? FRISCHE_TAGE_LEHRKRAFT : FRISCHE_TAGE) * TAG;
  const stand = Date.parse(z.claims_stand);
  return Number.isFinite(stand) && jetzt - stand <= frist ? user.id : null;
}

export interface FachZeileInfo {
  /** users.id der Fach-Person, zu der die gültige Fach-Sitzung gehört */
  userId: string;
  /** sessions.created_at */
  angelegt: string;
  /** sessions.id_hash: damit eine Fach-Sitzung aus einem zurückgezogenen Code verworfen wird (Paket 15) */
  idHash?: string;
}

export type Zugang =
  /** das Fach-Cookie gilt (nur, wenn eine Fach-Zeile übergeben wurde und sie nicht verworfen wurde) */
  | { verwende: "fach" }
  /** die Konto-Sitzung gilt: im Fach ist (frisch) die Fach-Person userId zugeordnet, das Fach stellt eine Fach-Sitzung aus. `code`: Code-Sitzung,
   *  die Fach-Sitzung ist fest und endet spätestens mit ihr (bis), und sie wird zum Code vermerkt. `sitzung`: id_hash der Konto-Sitzung, mit der die
   *  neue Fach-Sitzung endet */
  | { verwende: "konto"; userId: string; verwirfFach: boolean; sitzung: string; code?: { codeId: string | null; fachCode: string | null; bis: string } }
  /** niemand: kein gültiges Fach-Cookie, keine nutzbare Konto-Sitzung (oder keine frische Zuordnung) */
  | { verwende: "keinen"; verwirfFach: boolean };

/**
 * Tabelle 2.3 Nr. 1a samt Sperre und Abmelde-Marke. `fachZeile` ist die gültige (nicht abgelaufene) Fach-Sitzung des mitgesendeten
 * Fach-Cookies oder null. `verwirfFach`: die Fach-Zeile und das Fach-Cookie sind zu löschen und nicht zu benutzen.
 */
export function entscheideZugang(k: KontoKontext, c: Context, fachZeile: FachZeileInfo | null, jetzt = Date.now()): Zugang {
  let verwirfFach = false;
  let fachPerson: string | null = null;
  let zeile = fachZeile;
  if (zeile) {
    fachPerson = personDerFachPerson(k.roh, k.fach, zeile.userId);
    if ((fachPerson && sitzungsUrteil(k.roh, fachPerson, zeile.angelegt) !== "ok") || (zeile.idHash && codeFachSitzungVerworfen(k, zeile.idHash, fachPerson))) {
      verwirfFach = true;
      zeile = null;
    }
  }
  const konto = k.sitzungAn ? kontoSitzungDesBrowsers(k, c, jetzt) : null;
  if (zeile?.idHash && k.sitzungAn) {
    if (konto && fachPerson === konto.personId) {
      // dieselbe Person: Die Fach-Sitzung gehört ab jetzt zur Konto-Sitzung dieses Browsers und endet mit ihr
      verknuepfeFachSitzung(k, zeile.idHash, konto.idHash);
    } else {
      const zustand = !konto && leerlaufInDieserAnfrage(c) ? "leerlauf" : fachSitzungZustand(k, zeile.idHash, jetzt);
      if (zustand === "leerlauf") merkeLeerlauf(c, k);
      if (zustand !== "ok") { verwirfFach = true; zeile = null; }
    }
  }
  if (!konto) return zeile ? { verwende: "fach" } : { verwende: "keinen", verwirfFach };
  if (zeile) {
    if (fachPerson === konto.personId) return { verwende: "fach" };
    // Fach-Zeile ohne Konto-Person (Code, Einladung, Demo, lokaler Admin): jünger als die Konto-Sitzung heißt, sie entstand nach der Anmeldung
    if (fachPerson === null && Date.parse(zeile.angelegt) >= Date.parse(konto.angelegt)) return { verwende: "fach" };
    verwirfFach = true;
  }
  if (konto.perCode) {
    // Code-Sitzung (Paket 15): jedes Fach mit Zuordnung als Kind, ohne Frische; nie eine Lehrkraft-Zeile
    const kind = codeFachPerson(k, konto.personId);
    return kind ? { verwende: "konto", userId: kind, verwirfFach, sitzung: konto.idHash, code: { codeId: konto.codeId, fachCode: konto.fachCode, bis: konto.ablauf } } : { verwende: "keinen", verwirfFach };
  }
  const userId = frischeFachPerson(k, konto.personId, jetzt);
  return userId ? { verwende: "konto", userId, verwirfFach, sitzung: konto.idHash } : { verwende: "keinen", verwirfFach };
}

/**
 * Stellt eine Konto-Sitzung aus (frische ID, Cookie). Für den IServ-Login über den Umgebungsanbieter und die Anmeldung per Code (opt.code;
 * der Aufrufer prüft das und hat die alte Sitzung vorher gelöscht). Liefert false, wenn das Fach keine Konto-Sitzungen ausstellt, es das Schema nicht gibt oder die
 * Person gesperrt ist.
 */
export function legeKontoSitzungAn(db: DatabaseSync, c: Context, personId: string, opt: {
  secure: boolean; uuid?: string | null; env?: Umgebung; jetzt?: number;
  /** „Auf diesem Gerät angemeldet bleiben“ oder installierte App (Paket 19); ohne Angabe Browser mit Leerlauf-Frist */
  geraet?: Geraet | null;
  /** id_hash der Fach-Sitzung derselben Anmeldung: Sie endet mit dieser Konto-Sitzung */
  fachSitzung?: string;
  /** Anmeldung per Code (Paket 15): feste Sitzung von höchstens 12 Stunden, nicht länger als der Code gilt (bis); codeId null bei alten Fach-Codes,
   *  dann fachCode („fach:login_codes.id“), damit die Sitzung mit dem Zurückziehen im Fach endet. Mit Leerlauf-Frist und `geraet` (Paket 19) statt der
   *  12 Stunden die Dauer der Konto-Sitzung, nie länger als der Code: gleitend mit einem Code für alle Fächer, sonst fest. */
  code?: { codeId: string | null; fachCode?: string | null; bis?: string };
}): boolean {
  const k = kontoKontext(db, opt.secure, opt.env);
  if (!k || !k.sitzungAn) return false;
  const ziel = zielPerson(k.roh, personId);
  const jetzt = opt.jetzt ?? Date.now();
  const iso = new Date(jetzt).toISOString();
  const urteil = sitzungsUrteil(k.roh, ziel, iso);
  if (urteil === "gesperrt" || urteil === "unbekannt") return false;
  const id = crypto.randomBytes(32).toString("base64url");
  let ablauf = jetzt + k.tage * TAG;
  const bleibt = !!opt.code && codeBleibt(k, opt.geraet, opt.code.bis);
  // Sitzungen per Code sind fest, gleitend nur mit Haken oder App und einem Code für alle Fächer
  const gleitend = !opt.code || (bleibt && !!opt.code.codeId);
  if (opt.code) {
    // ein Code meldet nur als Kind an (Paket 15, Nr. 4): nie für eine Person mit Lehrkraft-Zuordnung
    if (hatLehrkraftZuordnung(k.roh, ziel)) return false;
    const bis = opt.code.bis ? Date.parse(opt.code.bis) : NaN;
    if (!bleibt) ablauf = jetzt + KONTO_CODE_SITZUNG_STUNDEN * 60 * 60 * 1000;
    if (Number.isFinite(bis)) ablauf = Math.min(ablauf, bis);
    if (ablauf <= jetzt) return false;
  }
  schreibe(
    k.roh,
    "INSERT INTO konto__sitzung (id_hash, person_id, created_at, expires_at, renewed_at, sliding, stille_versuche, uuid, per_code, code_id, fach_code, aktiv_am, geraet) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)",
    hashId(id), ziel, iso, new Date(ablauf).toISOString(), iso, gleitend ? 1 : 0, opt.code ? null : opt.uuid ?? null, opt.code ? 1 : 0, opt.code?.codeId ?? null,
    opt.code?.fachCode ?? null,
    // ohne Schalter bleibt beides leer: Beim Einschalten gelten laufende Sitzungen als Browser ohne Haken, ihre Frist beginnt dann
    k.leerlaufMs > 0 ? iso : null, k.leerlaufMs > 0 ? opt.geraet ?? null : null,
  );
  if (opt.fachSitzung) verknuepfeFachSitzung(k, opt.fachSitzung, hashId(id));
  uebernehmeAbos(c, k.roh, ziel, hashId(id));
  schreibeCookie(c, k, id, (ablauf - jetzt) / TAG);
  return true;
}

/**
 * Darf eine Anmeldung per Code länger als 12 Stunden gelten (Paket 19)? Nur mit Leerlauf-Frist, mit Haken oder in der installierten App und mit einem Code,
 * der selbst einen Ablauf nennt (Dauercode, Code für alle Fächer). Ein Tagescode, der nur einmal gilt, bleibt bei 12 Stunden.
 */
export const codeBleibt = (k: Pick<KontoKontext, "leerlaufMs">, geraet: Geraet | null | undefined, codeBis: string | undefined): boolean =>
  k.leerlaufMs > 0 && !!geraet && !!codeBis && Number.isFinite(Date.parse(codeBis));

/**
 * Nach einer Anmeldung im Fach ohne Konto-Sitzung (Code nur für dieses Fach, Einladung, lokaler Admin, Anbieter aus der Verwaltung): Beginn der eigenen
 * Leerlauf-Frist mit der Wahl des Geräts. Ohne Schalter nichts.
 */
export function merkeFachAnmeldung(db: DatabaseSync, fachSitzung: string, geraet: Geraet | null, env: Umgebung = process.env) {
  kontoPruefung(() => {
    const k = kontoKontext(db, true, env);
    if (k) beginneFachFrist(k, fachSitzung, geraet);
  });
}

/**
 * Löscht die Konto-Sitzung dieses Browsers (Zeile und Cookie): bei jedem Login jeder Anmeldeform und beim Abmelden. Läuft, sobald die
 * Schicht läuft, unabhängig von KONTO_SITZUNG (sonst bliebe nach einem Code-Login in einem Fach mit „aus“ die Konto-Sitzung der
 * Vorperson in den Fächern mit „an“ wirksam, Plan 2.3 Geltungsbereich). Ohne Schicht: nichts.
 */
export function loescheKontoSitzungDesBrowsers(db: DatabaseSync, c: Context, secure: boolean, env: Umgebung = process.env) {
  const k = kontoKontext(db, secure, env);
  if (!k) return;
  loescheLeerlaufHinweis(c, secure);
  const id = getCookie(c, kontoCookieName(secure));
  if (!id) return;
  if (id.length <= 200) {
    const person = eine<{ person_id: string }>(k.roh, "SELECT person_id FROM konto__sitzung WHERE id_hash = ?", hashId(id))?.person_id;
    beendeKontoSitzung(k.roh, hashId(id));
    if (person) merkeVorgaenger(c, { person: zielPerson(k.roh, person), sitzung: hashId(id) });
  }
  loescheCookie(c, k);
}

/** Läuft die Konto-Schicht für diese Verbindung (Schalter, Gesamtdatei, Schema)? */
export function kontoSchichtLaeuft(db: DatabaseSync, secure: boolean, env: Umgebung = process.env): boolean {
  return kontoKontext(db, secure, env) !== null;
}

/** Warnzeile für den Start: KONTO_SITZUNG=an, aber PUBLIC_URL ohne https (das Cookie bekäme kein __Host- und kein Secure, Plan 2.3), sonst null */
export function kontoSitzungStartHinweis(db: DatabaseSync, secure: boolean, env: Umgebung = process.env): string | null {
  const fach = kontoFach(db);
  if (!fach || !kontoSitzungAn(fach, env) || secure) return null;
  return `[konto] KONTO_SITZUNG=an für ${fach}, aber PUBLIC_URL hat kein https: Das Konto-Cookie heißt dann mer_session und hat weder Präfix __Host- noch Secure. Für den Betrieb PUBLIC_URL mit https setzen.`;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Sperre, Entzug und Abmelden (Plan 2.3, Paket 6c). Alles hier läuft, sobald die Schicht läuft, unabhängig von KONTO_SITZUNG: Ein
// Ausschalten der Konto-Sitzung hebt keine Sperre und keine Abmeldung auf. Ohne Schicht (Standard) tut nichts davon etwas.

/** Text, wenn eine gesperrte Person sich anmelden will (Code, Einladung, lokaler Admin, IServ). Keine Begründung: Die Schule klärt das. */
export const GESPERRT_HINWEIS = GESPERRT_TEXT;

/** Konto-Person der Fach-Person (Zielperson) samt Zustand, oder null: Schicht aus, keine Zuordnung */
function personMitZustand(k: KontoKontext, userId: string): { id: string; gesperrt: boolean } | null {
  const id = personDerFachPerson(k.roh, k.fach, userId);
  if (!id) return null;
  const p = eine<{ state: string }>(k.roh, "SELECT state FROM konto__person WHERE id = ?", id);
  return p ? { id, gesperrt: p.state === "gesperrt" } : null;
}

/**
 * Ist die Konto-Person dieser Fach-Person gesperrt? Falsch ohne laufende Schicht und für Fach-Personen ohne Zuordnung (Code, Einladung,
 * lokaler Admin, Demo, nie angemeldet über IServ: Eine Konto-Sperre erreicht sie nicht, 2.3 Nr. 4). Fail-closed: Scheitert die Abfrage,
 * wirft das einen HttpError 503.
 */
export function fachPersonGesperrt(db: DatabaseSync, userId: string, env: Umgebung = process.env): boolean {
  return kontoPruefung(() => {
    const k = kontoKontext(db, true, env);
    return k ? (personMitZustand(k, userId)?.gesperrt ?? false) : false;
  });
}

/**
 * Hat diese Fach-Person eine Zuordnung zu einer Konto-Person? Ohne laufende Schicht immer false. Fail-closed (503). Der IServ-Callback
 * braucht das, wenn der Konto-Schritt gescheitert ist: Ohne Zuordnung lässt sich die Sperre nicht prüfen, die Anmeldung gilt dann als gescheitert.
 */
export function fachPersonZugeordnet(db: DatabaseSync, userId: string, env: Umgebung = process.env): boolean {
  return kontoPruefung(() => {
    const k = kontoKontext(db, true, env);
    return k ? personDerFachPerson(k.roh, k.fach, userId) !== null : false;
  });
}

/** Wirft 403, wenn die Konto-Person dieser Fach-Person gesperrt ist: für jede Stelle, die eine Sitzung oder einen Schlüssel ausstellt */
export function weigereGesperrte(db: DatabaseSync, userId: string, env: Umgebung = process.env) {
  if (fachPersonGesperrt(db, userId, env)) throw new HttpError(403, GESPERRT_HINWEIS);
}

/**
 * Entzug (Plan 2.3 „Entzug überall“): Löscht die Konto-Sitzungen der Konto-Person dieser Fach-Person. Jede Stelle, die Fach-Sitzungen
 * einer Person löscht (Einladung zurückziehen, Passwort-Zurücksetzen eines lokalen Admins, Sperren), ruft das zusätzlich, sonst
 * führte die Konto-Sitzung weiter in die Fächer. Ohne Schicht oder ohne Zuordnung ohne Wirkung (Einladungs- und lokale Personen haben nie eine).
 * Liefert die Zahl der gelöschten Konto-Sitzungen. Fail-closed (503).
 */
export function entzieheKontoSitzungen(db: DatabaseSync, userId: string, env: Umgebung = process.env): number {
  return kontoPruefung(() => {
    const k = kontoKontext(db, true, env);
    const person = k ? personDerFachPerson(k.roh, k.fach, userId) : null;
    return k && person ? Number(schreibe(k.roh, "DELETE FROM konto__sitzung WHERE person_id = ?", person).changes) : 0;
  });
}

/** Konto-Personen dieser Anfrage: die der Konto-Sitzung dieses Browsers und die der Fach-Person (nur wenn zugeordnet) */
function personenDerAnfrage(k: KontoKontext, c: Context, fachUserId: string | null): string[] {
  const personen = new Set<string>();
  const id = getCookie(c, kontoCookieName(k.secure));
  if (id && id.length <= 200) {
    const zeile = eine<{ person_id: string }>(k.roh, "SELECT person_id FROM konto__sitzung WHERE id_hash = ?", hashId(id));
    if (zeile) personen.add(zielPerson(k.roh, zeile.person_id));
  }
  const fachPerson = fachUserId ? personDerFachPerson(k.roh, k.fach, fachUserId) : null;
  if (fachPerson) personen.add(fachPerson);
  return [...personen];
}

/**
 * „Abmelden“ (Paket 19): beendet die Konto-Sitzung dieses Browsers und damit alle Fach-Sitzungen, die zu ihr gehören (auch die, deren Konto-Cookie der
 * Browser verloren hat: `fachCookieWert` führt über die Fach-Sitzung zu ihr). Keine Marke, andere Geräte bleiben angemeldet. Liefert die betroffenen
 * Personen. Der Aufrufer löscht danach die Fach-Zeile und die Cookies.
 */
export function kontoAbmeldenHier(k: KontoKontext, c: Context, fachUserId: string | null, fachCookieWert?: string): string[] {
  const personen = personenDerAnfrage(k, c, fachUserId);
  const id = getCookie(c, kontoCookieName(k.secure));
  const sitzungen = new Set<string>();
  if (id && id.length <= 200) sitzungen.add(hashId(id));
  const fachHash = fachUserId && fachCookieWert && fachCookieWert.length <= 200 ? hashId(fachCookieWert) : null;
  const ueberFach = fachHash ? liesFachSitzung(k, fachHash)?.sitzung : null;
  if (ueberFach) sitzungen.add(ueberFach);
  inTransaktion(k.roh, () => {
    for (const s of sitzungen) beendeKontoSitzung(k.roh, s);
    if (fachHash) beendeFachAbos(k, fachHash);
  });
  return personen;
}

/**
 * „Überall abmelden“ (Plan 2.3): Löscht serverseitig alle Konto-Sitzungen der Person und setzt die Abmelde-Marke. Fach-Zeilen anderer Fächer
 * löscht der Worker nicht (er schreibt nur sein Präfix); jedes Fach verwirft sie beim Laden, wenn sie älter als die Marke sind.
 * Betroffen sind die Person der Konto-Sitzung dieses Browsers und die Person der Fach-Zeile des aufrufenden Fachs (nur wenn zugeordnet).
 * Liefert die betroffenen Personen. Der Aufrufer löscht danach die Fach-Zeile und die Cookies.
 */
export function kontoAbmelden(k: KontoKontext, c: Context, fachUserId: string | null, jetzt = new Date().toISOString()): string[] {
  const personen = personenDerAnfrage(k, c, fachUserId);
  if (!personen.length) return [];
  inTransaktion(k.roh, () => {
    for (const person of personen) {
      schreibe(k.roh, "DELETE FROM konto__sitzung WHERE person_id = ?", person);
      abmeldeMarke(k.roh, person, jetzt);
    }
  });
  return personen;
}

/** Aufräumlauf (cleanupExpired): abgelaufene Konto-Sitzungen löschen, dazu erledigte Anmeldecodes und ihre Sitzungsvermerke. Ohne Schicht nichts. */
export function loescheAbgelaufeneKontoSitzungen(db: DatabaseSync, jetzt = new Date(), env: Umgebung = process.env): number {
  const k = kontoKontext(db, true, env);
  if (!k) return 0;
  if (k.sitzungAn) raeumeLeerlaufAuf(k, jetzt);
  const zahl = Number(schreibe(k.roh, "DELETE FROM konto__sitzung WHERE expires_at <= ?", jetzt.toISOString()).changes);
  raeumeKontoCodesAuf(k.roh, jetzt);
  return zahl;
}
