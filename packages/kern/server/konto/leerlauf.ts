// Abmelden nach Inaktivität und Herkunft der Fach-Sitzungen (Plan einheitliche Anmeldung, Paket 19). Alles nur mit laufender Konto-Schicht und
// KONTO_SITZUNG=an im Fach; die Frist nur mit KONTO_LEERLAUF_MINUTEN > 0.
//
//   - Gerät einer Anmeldung: „bleiben“ (Haken „Auf diesem Gerät angemeldet bleiben“), „app“ (installierte App) oder keines (Browser ohne Haken). Nur ohne
//     Gerät gilt die Frist, sonst bleibt es bei der gleitenden Dauer.
//   - Letzte Eingabe: konto__sitzung.aktiv_am. Nur die Aktivitätsroute (konto/aktivitaet.ts) schiebt sie weiter, nie eine gewöhnliche Anfrage. Geprüft
//     wird bei JEDER Anfrage, vor jeder gleitenden Verlängerung. Laufende Sitzungen ohne Zeitpunkt (Einschalten des Schalters) beginnen ihre Frist
//     mit der nächsten Anfrage.
//   - Fach-Sitzungen (konto__fach_sitzung): Jede trägt die Konto-Sitzung, zu der sie gehört, und gilt nur, solange es diese gibt. So beendet „Abmelden“ in
//     einem Fach auch die anderen Fächer dieses Browsers, ohne Abmelde-Marke und ohne ein anderes Gerät zu treffen. Anmeldungen ohne Konto-Sitzung
//     (Code nur für ein Fach, Einladung, lokaler Admin, alte Fach-Sitzung) haben ihre Frist in derselben Tabelle, jede für sich.
//   - Push-Abos (konto__abo_anmeldung): Ein Abo merkt sich die Anmeldung, in der es angemeldet wurde, und endet mit ihr (Abmelden, Leerlauf). Ein
//     gewöhnlicher Ablauf nach 30 Tagen beendet es nicht: Nach den Ferien sollen Mitteilungen noch ankommen, wie bisher.
//   - Nach dem Leerlauf: Cookie mer_leerlauf für den Hinweis auf der Anmeldeseite, dazu das Merkmal „neu anmelden“ (OIDC_NACH_ABMELDEN) wie beim Abmelden.
//
// Ohne Laufzeit-Import von @app. Konto-Tabellen nur über roh(), Fach-Tabelle sessions über die Fach-Verbindung.

import crypto from "node:crypto";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { alle, eine, schreibe, type KontoRoh } from "./db.ts";
import { merkeNeuAnmelden } from "./neu-anmelden.ts";
import type { KontoKontext } from "./sitzung.ts";

/** Geräte ohne Leerlauf-Frist; ein Browser ohne Haken hat keines (null) */
export type Geraet = "bleiben" | "app";

/** Gerät aus einer Anfrage (Login-Start ?geraet=…, Körper der Anmeldung); Unbekanntes gilt als Browser ohne Haken */
export const geraetAus = (wert: unknown): Geraet | null => (wert === "bleiben" || wert === "app" ? wert : null);

/**
 * Merkt die Wahl des Geräts im Anmeldeablauf (oidc_flows des Fachs): Sie überdauert so den Umweg über den Anbieter, ohne in der Redirect-URI zu stehen.
 * Nur mit Leerlauf-Frist; ohne Schalter hat die Tabelle die Spalte womöglich nicht.
 */
export function merkeFlowGeraet(k: KontoKontext | null, flowId: string, geraet: Geraet | null) {
  if (k && k.leerlaufMs > 0 && geraet) k.db.prepare("UPDATE oidc_flows SET geraet = ? WHERE id = ?").run(geraet, flowId);
}
export const flowGeraet = (flow: object): Geraet | null => geraetAus((flow as { geraet?: unknown }).geraet);

export interface LeerlaufZeile { aktiv_am: string | null; geraet: string | null }

/** Ist die Frist dieser Anmeldung verstrichen? Nie ohne Schalter, nie mit Gerät, nie vor dem Beginn der Frist. Ein unlesbarer Zeitpunkt gilt als verstrichen. */
export function leerlaufVorbei(k: Pick<KontoKontext, "leerlaufMs">, z: LeerlaufZeile, jetzt: number): boolean {
  if (k.leerlaufMs <= 0 || geraetAus(z.geraet) || z.aktiv_am === null) return false;
  return !(jetzt - Date.parse(z.aktiv_am) < k.leerlaufMs);
}

/** Restzeit in ganzen Sekunden (abgerundet, nie negativ) oder null: keine Frist */
export function leerlaufRest(k: Pick<KontoKontext, "leerlaufMs">, z: LeerlaufZeile, jetzt: number): number | null {
  if (k.leerlaufMs <= 0 || geraetAus(z.geraet)) return null;
  const stand = z.aktiv_am === null ? jetzt : Math.min(Date.parse(z.aktiv_am), jetzt);
  return Math.max(0, Math.floor((stand + k.leerlaufMs - jetzt) / 1000));
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Hinweis nach dem Leerlauf

export const LEERLAUF_COOKIE = "mer_leerlauf";
/** so lange zeigt die Anmeldeseite den Hinweis höchstens (ein Schultag) */
const LEERLAUF_COOKIE_SEKUNDEN = 8 * 60 * 60;
const MARKE = "kontoLeerlauf";
type Ablage = Context<{ Variables: Record<string, unknown> }>;

/** Diese Anfrage hat eine Anmeldung wegen Leerlauf beendet: Hinweis-Cookie und Merkmal für die neue Anmeldung setzen */
export function merkeLeerlauf(c: Context, k: Pick<KontoKontext, "secure" | "env">) {
  if (leerlaufInDieserAnfrage(c)) return;
  (c as Ablage).set(MARKE, true);
  setCookie(c, LEERLAUF_COOKIE, "1", { httpOnly: true, sameSite: "Lax", secure: k.secure, path: "/", maxAge: LEERLAUF_COOKIE_SEKUNDEN });
  merkeNeuAnmelden(c, k.secure, k.env);
}

export const leerlaufInDieserAnfrage = (c: Context): boolean => (c as Ablage).get(MARKE) === true;

/** Endete die letzte Anmeldung dieses Browsers durch Leerlauf (und niemand hat sich seither an- oder abgemeldet)? */
export const endeteDurchLeerlauf = (c: Context): boolean => leerlaufInDieserAnfrage(c) || getCookie(c, LEERLAUF_COOKIE) === "1";

/** Bei jeder Anmeldung und beim Abmelden von Hand: Der Hinweis hat sich erledigt */
export function loescheLeerlaufHinweis(c: Context, secure: boolean) {
  if (!endeteDurchLeerlauf(c)) return;
  (c as Ablage).set(MARKE, false);
  deleteCookie(c, LEERLAUF_COOKIE, { path: "/", secure });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Konto-Sitzung beenden

/** Beendet eine Konto-Sitzung (Abmelden, Leerlauf, neue Anmeldung im selben Browser) samt den Push-Abos, die in ihr angemeldet wurden */
export function beendeKontoSitzung(roh: KontoRoh, idHash: string) {
  beendeAbos(roh, idHash);
  schreibe(roh, "DELETE FROM konto__sitzung WHERE id_hash = ?", idHash);
}

const beendeAbos = (roh: KontoRoh, anmeldung: string) => schreibe(roh, "UPDATE konto__abo_anmeldung SET beendet = 1 WHERE anmeldung = ? AND beendet = 0", anmeldung);

const VORGAENGER = "kontoVorgaenger";

/** Die Anmeldung, die eine neue Anmeldung in dieser Anfrage ersetzt */
export const merkeVorgaenger = (c: Context, v: { person: string; sitzung: string }) => (c as Ablage).set(VORGAENGER, v);

/** Meldet sich dieselbe Person im selben Browser neu an (etwa für die Verwaltung), gelten ihre Push-Abos aller Fächer mit der neuen Konto-Sitzung weiter */
export function uebernehmeAbos(c: Context, roh: KontoRoh, person: string, sitzung: string) {
  const v = (c as Ablage).get(VORGAENGER) as { person: string; sitzung: string } | undefined;
  if (v?.person === person) schreibe(roh, "UPDATE konto__abo_anmeldung SET anmeldung = ?, beendet = 0 WHERE anmeldung = ?", sitzung, v.sitzung);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Fach-Sitzungen

interface FachSitzungZeile extends LeerlaufZeile { sitzung: string | null }

export function liesFachSitzung(k: KontoKontext, idHash: string): FachSitzungZeile | undefined {
  return eine<FachSitzungZeile>(k.roh, "SELECT sitzung, aktiv_am, geraet FROM konto__fach_sitzung WHERE fach = ? AND id_hash = ?", k.fach, idHash);
}

/** Hält fest, dass diese Fach-Sitzung zu dieser Konto-Sitzung gehört (schreibt nur bei einer Änderung) */
export function verknuepfeFachSitzung(k: KontoKontext, idHash: string, sitzung: string) {
  if (liesFachSitzung(k, idHash)?.sitzung === sitzung) return;
  schreibe(
    k.roh,
    `INSERT INTO konto__fach_sitzung (fach, id_hash, sitzung, aktiv_am, geraet) VALUES (?, ?, ?, NULL, NULL)
     ON CONFLICT(fach, id_hash) DO UPDATE SET sitzung = excluded.sitzung, aktiv_am = NULL, geraet = NULL`,
    k.fach, idHash, sitzung,
  );
}

/** Beginnt die Frist einer Fach-Sitzung ohne Konto-Sitzung; `geraet` aus der Anmeldung. Ohne Schalter nichts. */
export function beginneFachFrist(k: KontoKontext, idHash: string, geraet: Geraet | null, jetzt: number = Date.now()) {
  if (!k.sitzungAn || k.leerlaufMs <= 0) return;
  schreibe(
    k.roh,
    `INSERT INTO konto__fach_sitzung (fach, id_hash, sitzung, aktiv_am, geraet) VALUES (?, ?, NULL, ?, ?)
     ON CONFLICT(fach, id_hash) DO UPDATE SET aktiv_am = excluded.aktiv_am, geraet = excluded.geraet WHERE konto__fach_sitzung.sitzung IS NULL`,
    k.fach, idHash, new Date(jetzt).toISOString(), geraet,
  );
}

/** Schlüssel einer Anmeldung ohne Konto-Sitzung in konto__abo_anmeldung (der Doppelpunkt kommt in einem id_hash nie vor) */
const fachAnmeldung = (fach: string, idHash: string) => `${fach}:${idHash}`;

/**
 * Gilt diese Fach-Sitzung noch? „beendet“: Ihre Konto-Sitzung gibt es nicht mehr. „leerlauf“: Die Frist (der Konto-Sitzung oder ihre eigene) ist
 * verstrichen; die Konto-Sitzung und die Abos enden dann gleich hier. Eine Fach-Sitzung ohne Eintrag stammt aus der Zeit vor Paket 19 oder aus einer
 * Anmeldung ohne Konto: Sie gilt wie bisher, mit Schalter beginnt ihre Frist jetzt.
 */
export function fachSitzungZustand(k: KontoKontext, idHash: string, jetzt: number): "ok" | "beendet" | "leerlauf" {
  const z = liesFachSitzung(k, idHash);
  if (z?.sitzung) {
    const s = eine<LeerlaufZeile & { expires_at: string }>(k.roh, "SELECT expires_at, aktiv_am, geraet FROM konto__sitzung WHERE id_hash = ?", z.sitzung);
    if (!s || Date.parse(s.expires_at) <= jetzt) return "beendet";
    if (leerlaufVorbei(k, s, jetzt)) { beendeKontoSitzung(k.roh, z.sitzung); return "leerlauf"; }
    beginneKontoFrist(k, z.sitzung, s, jetzt);
    return "ok";
  }
  if (k.leerlaufMs <= 0) return "ok";
  if (!z || (z.aktiv_am === null && !geraetAus(z.geraet))) { beginneFachFrist(k, idHash, null, jetzt); return "ok"; }
  if (!leerlaufVorbei(k, z, jetzt)) return "ok";
  beendeAbos(k.roh, fachAnmeldung(k.fach, idHash));
  return "leerlauf";
}

/** „Abmelden“ ohne Konto-Sitzung (Code nur für ein Fach, Einladung, lokaler Admin): Die Abos dieser Fach-Sitzung enden mit ihr */
export const beendeFachAbos = (k: KontoKontext, idHash: string) => beendeAbos(k.roh, fachAnmeldung(k.fach, idHash));

/** Laufende Konto-Sitzung ohne Zeitpunkt (aus der Zeit vor dem Einschalten): Die Frist beginnt mit dieser Anfrage */
export function beginneKontoFrist(k: KontoKontext, idHash: string, z: LeerlaufZeile, jetzt: number) {
  if (k.leerlaufMs <= 0 || z.aktiv_am !== null || geraetAus(z.geraet)) return;
  schreibe(k.roh, "UPDATE konto__sitzung SET aktiv_am = ? WHERE id_hash = ? AND aktiv_am IS NULL", new Date(jetzt).toISOString(), idHash);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Push-Abos

const endpointHash = (endpoint: string) => crypto.createHash("sha256").update(endpoint).digest("hex");

/** Vermerkt, in welcher Anmeldung dieses Abo angemeldet wurde. `fach` '' = Merici-App. `sitzung`: id_hash der Konto-Sitzung, sonst die Fach-Sitzung. */
export function merkeAboAnmeldung(k: KontoKontext, fach: string, endpoint: string, a: { sitzung: string | null; fachSitzung: string | null }) {
  const anmeldung = a.sitzung ?? (a.fachSitzung ? liesFachSitzung(k, a.fachSitzung)?.sitzung ?? fachAnmeldung(k.fach, a.fachSitzung) : null);
  if (!anmeldung) return;
  schreibe(
    k.roh,
    `INSERT INTO konto__abo_anmeldung (fach, endpoint_hash, anmeldung, beendet, updated_at) VALUES (?, ?, ?, 0, ?)
     ON CONFLICT(fach, endpoint_hash) DO UPDATE SET anmeldung = excluded.anmeldung, beendet = 0, updated_at = excluded.updated_at`,
    fach, endpointHash(endpoint), anmeldung, new Date().toISOString(),
  );
}

/** Endete die Anmeldung dieses Abos durch Abmelden oder Leerlauf (auch einen, den noch keine Anfrage bemerkt hat)? Abos ohne Vermerk: nein, wie bisher. */
export function aboAnmeldungBeendet(k: KontoKontext, fach: string, endpoint: string, jetzt: number = Date.now()): boolean {
  const a = eine<{ anmeldung: string; beendet: number }>(k.roh, "SELECT anmeldung, beendet FROM konto__abo_anmeldung WHERE fach = ? AND endpoint_hash = ?", fach, endpointHash(endpoint));
  if (!a) return false;
  if (a.beendet === 1) return true;
  const trenner = a.anmeldung.indexOf(":");
  const z = trenner < 0
    ? eine<LeerlaufZeile>(k.roh, "SELECT aktiv_am, geraet FROM konto__sitzung WHERE id_hash = ?", a.anmeldung)
    : eine<LeerlaufZeile>(k.roh, "SELECT aktiv_am, geraet FROM konto__fach_sitzung WHERE fach = ? AND id_hash = ? AND sitzung IS NULL", a.anmeldung.slice(0, trenner), a.anmeldung.slice(trenner + 1));
  return !!z && leerlaufVorbei(k, z, jetzt);
}

/** Das Abo ist gelöscht: den Vermerk mit löschen */
export function vergissAboAnmeldung(k: KontoKontext, fach: string, endpoint: string) {
  schreibe(k.roh, "DELETE FROM konto__abo_anmeldung WHERE fach = ? AND endpoint_hash = ?", fach, endpointHash(endpoint));
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Aufräumen

/**
 * Aufräumlauf (stündlich, VOR dem Löschen abgelaufener Konto-Sitzungen): Abos verstrichener Anmeldungen als beendet vermerken, solange deren Zeilen noch
 * da sind, und die Vermerke verschwundener Fach-Sitzungen dieses Fachs löschen. Verstrichene Konto-Sitzungen bleiben bis zur nächsten Anfrage des Browsers
 * (dann kommt der Hinweis) oder bis zu ihrem Ablauf stehen; gelten tun sie nicht mehr.
 */
export function raeumeLeerlaufAuf(k: KontoKontext, jetzt: Date) {
  if (k.leerlaufMs > 0) {
    const grenze = new Date(jetzt.getTime() - k.leerlaufMs).toISOString();
    schreibe(
      k.roh,
      `UPDATE konto__abo_anmeldung SET beendet = 1 WHERE beendet = 0 AND anmeldung IN (
         SELECT id_hash FROM konto__sitzung WHERE geraet IS NULL AND aktiv_am <= ?
         UNION ALL SELECT fach || ':' || id_hash FROM konto__fach_sitzung WHERE sitzung IS NULL AND geraet IS NULL AND aktiv_am <= ?)`,
      grenze, grenze,
    );
  } else {
    // Schalter aus: alte Zeitpunkte vergessen, sonst endeten beim nächsten Einschalten laufende Anmeldungen sofort statt nach der vollen Frist
    schreibe(k.roh, "UPDATE konto__sitzung SET aktiv_am = NULL WHERE aktiv_am IS NOT NULL");
    schreibe(k.roh, "UPDATE konto__fach_sitzung SET aktiv_am = NULL WHERE aktiv_am IS NOT NULL");
  }
  const vorhanden = new Set((k.db.prepare("SELECT id_hash FROM sessions").all() as { id_hash: string }[]).map((z) => z.id_hash));
  for (const z of alle<{ id_hash: string }>(k.roh, "SELECT id_hash FROM konto__fach_sitzung WHERE fach = ?", k.fach)) {
    if (!vorhanden.has(z.id_hash)) schreibe(k.roh, "DELETE FROM konto__fach_sitzung WHERE fach = ? AND id_hash = ?", k.fach, z.id_hash);
  }
  // Vermerke ohne Abo (Gerät selbst abgemeldet): nach gut einem Jahr, dann hat die 120-Tage-Frist der Abos längst gegriffen
  schreibe(k.roh, "DELETE FROM konto__abo_anmeldung WHERE updated_at < ?", new Date(jetzt.getTime() - 400 * 24 * 60 * 60 * 1000).toISOString());
}
