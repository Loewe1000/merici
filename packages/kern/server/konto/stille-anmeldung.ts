// Stille Anmeldung (Plan einheitliche Anmeldung, 2.4, Paket 7a): „Fach öffnen“. Eine Person mit gültiger Konto-Sitzung, aber ohne frische
// Zuordnung im Fach, soll ohne Passwort in dieses Fach kommen. Der Klick im Fach sendet einen fetch-POST mit JSON (kein Formular: die CSP
// erlaubt kein form-action auf Weiterleitungsziele, und der Inhalt ginge nicht als JSON durch); die Antwort liefert { url } (die IServ-URL
// mit prompt=none), danach navigiert der Client dorthin.
//
// Was hier steht (die Verdrahtung mit dem OIDC-Ablauf steht in server/oidc.ts):
//   - Start prüfen: Konto-Sitzung gültig, Fach nimmt sie an, Spalten da, iserv_uuid bekannt, Schleifenbremse frei.
//   - Flow-Zeile kennzeichnen (Spalten in oidc_flows, die ensureKontoSchema anlegt): stille=1, Rücksprung-Fach und fester Pfad, erwartete Person.
//     Die Flow-ID im Flow-Cookie ist das Einmal-Token, der Callback löst die Zeile einmal ein und löscht sie.
//   - Rückkehr prüfen: Gehört die mitgesendete Konto-Sitzung noch zur erwarteten Person (auf einem Schul-iPad kann das Kind wechseln)? Passt die
//     Identität aus den Claims zu ihr (iserv_uuid, sonst keine stille Anmeldung)? Ein Widerspruch (anderer Mensch im IServ-Browser) verknüpft nie.
//   - Schleifenbremse: höchstens ein stiller Versuch je Konto-Sitzung und Fach und Stunde (konto__sitzung.stille_versuche, ein JSON-Objekt
//     Fach zu Zeitpunkt des letzten Versuchs). Ein Login im Fach stellt eine neue Konto-Sitzung aus und setzt den Zähler damit zurück.
//
// Der Rücksprung ist nicht wählbar: Der Start liest nichts aus dem Körper der Anfrage. Ziel ist immer das eigene Fach und ein Pfad aus
// STILLE_RUECKSPRUNG_PFADE. Ohne Laufzeit-Import von @app (nur node:sqlite, hono und die Konto-Module).

import type { DatabaseSync } from "node:sqlite";
import type { Context } from "hono";
import { herkunftsPruefer } from "../sicherheit.ts";
import { alle, eine, schreibe, type KontoRoh } from "./db.ts";
import { zielPerson } from "./personen.ts";
import { stilleFlowSpaltenDa } from "./schema.ts";
import { kontoKontext, kontoSitzungDesBrowsers, type GeladeneKontoSitzung, type KontoKontext } from "./sitzung.ts";

type Umgebung = Record<string, string | undefined>;

/** Pfad der Route im Anbieter-Unterpfad (/auth/iserv); der Client ruft „/auth/iserv“ + STILLE_ROUTE auf (api-basis.ts, STILLE_ANMELDUNG_PFAD) */
export const STILLE_ROUTE = "/stille-anmeldung";

/** Feste Rücksprungpfade im eigenen Fach (nach der Rückkehr zeigt der Callback immer dorthin). Nie ein freier Wert. */
export const STILLE_RUECKSPRUNG_PFADE: readonly string[] = ["/"];

/** Pause zwischen zwei stillen Versuchen derselben Konto-Sitzung im selben Fach */
export const STILLE_PAUSE_MS = 60 * 60 * 1000;

/** Antwort des Starts, wenn der stille Weg nicht möglich ist: Der Client fällt auf den normalen Klick „Mit IServ anmelden“ zurück */
export const STILLE_NEIN_TEXT = "Das Öffnen ohne neue Anmeldung ist gerade nicht möglich. Bitte melde dich mit IServ an.";

export type StilleNein = "aus" | "keine-spalten" | "keine-sitzung" | "code" | "ohne-uuid" | "pause";

export type StilleStart =
  | { ok: true; k: KontoKontext; sitzung: GeladeneKontoSitzung }
  | { ok: false; grund: StilleNein };

// ---------------------------------------------------------------------------------------------------------------------------------
// Anfrage des Klicks

/**
 * Prüft die Anfrage des Klick-Dialogs wie csrfGuard die Anfragen unter /api (die Route liegt unter /auth, dort läuft csrfGuard nicht):
 * Herkunft (Origin, Referer, Sec-Fetch-Site) muss zur eigenen Adresse passen, ein Körper muss JSON sein (ein Formular-POST geht nie durch).
 * Liefert null, wenn die Anfrage in Ordnung ist, sonst Status und Text.
 */
export function pruefeStilleAnfrage(c: Context, publicUrl: string): { status: 403 | 415; error: string } | null {
  if (!herkunftsPruefer(publicUrl)((name) => c.req.header(name))) return { status: 403, error: "Anfrage von einer fremden Seite abgelehnt." };
  const hatKoerper = Number(c.req.header("content-length") ?? 0) > 0 || c.req.header("transfer-encoding") !== undefined;
  if (hatKoerper && !/^application\/json\b/i.test(c.req.header("content-type") ?? "")) return { status: 415, error: "Bitte als JSON senden (Content-Type: application/json)." };
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Schleifenbremse

function leseVersuche(roh: KontoRoh, idHash: string): Record<string, string> {
  const zeile = eine<{ stille_versuche: string | null }>(roh, "SELECT stille_versuche FROM konto__sitzung WHERE id_hash = ?", idHash);
  if (!zeile?.stille_versuche) return {};
  try {
    const wert = JSON.parse(zeile.stille_versuche) as unknown;
    if (!wert || typeof wert !== "object" || Array.isArray(wert)) return {};
    return Object.fromEntries(Object.entries(wert as Record<string, unknown>).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  } catch {
    return {};
  }
}

function schreibeVersuche(roh: KontoRoh, idHash: string, versuche: Record<string, string>) {
  schreibe(roh, "UPDATE konto__sitzung SET stille_versuche = ? WHERE id_hash = ?", Object.keys(versuche).length ? JSON.stringify(versuche) : null, idHash);
}

/** Darf diese Konto-Sitzung in diesem Fach jetzt einen stillen Versuch machen (der letzte liegt mehr als eine Stunde zurück oder fehlt)? */
export function stilleVersuchErlaubt(k: KontoKontext, idHash: string, jetzt = Date.now()): boolean {
  const letzter = Date.parse(leseVersuche(k.roh, idHash)[k.fach] ?? "");
  return !Number.isFinite(letzter) || jetzt - letzter >= STILLE_PAUSE_MS;
}

/** Hält fest, dass dieser stille Versuch beginnt (vor der Weiterleitung, damit auch ein abgestürzter Versuch zählt) */
export function notiereStilleVersuch(k: KontoKontext, idHash: string, jetzt = Date.now()) {
  schreibeVersuche(k.roh, idHash, { ...leseVersuche(k.roh, idHash), [k.fach]: new Date(jetzt).toISOString() });
}

/** Nach gelungener stiller Anmeldung: der Zähler dieses Fachs entfällt (ein späterer Fachwechsel darf wieder still versuchen) */
export function loescheStilleVersuch(k: KontoKontext, idHash: string) {
  const versuche = leseVersuche(k.roh, idHash);
  if (!(k.fach in versuche)) return;
  delete versuche[k.fach];
  schreibeVersuche(k.roh, idHash, versuche);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Start

/** Hat die Person irgendwo eine Kennung mit iserv_uuid (Konto-Identität) oder die Sitzung die uuid ihrer Anmeldung? Ohne sie gibt es keinen stillen Weg (2.4, feste Regel). */
function uuidBekannt(roh: KontoRoh, personId: string, sitzung: GeladeneKontoSitzung): boolean {
  if (sitzung.uuid) return true;
  return alle<{ person_id: string; iserv_uuid: string | null }>(roh, "SELECT person_id, iserv_uuid FROM konto__identitaet WHERE iserv_uuid IS NOT NULL")
    .some((i) => zielPerson(roh, i.person_id) === personId);
}

/**
 * Darf der stille Weg für diesen Browser beginnen? Gründe für ein Nein (der Client fällt dann auf den normalen Klick zurück): Schicht oder
 * Konto-Sitzung im Fach aus, Spalten in oidc_flows fehlen, keine gültige Konto-Sitzung, keine iserv_uuid bekannt, ein Versuch in der letzten Stunde.
 */
export function stilleStartPruefen(db: DatabaseSync, secure: boolean, c: Context, env: Umgebung = process.env, jetzt = Date.now()): StilleStart {
  const k = kontoKontext(db, secure, env);
  if (!k || !k.sitzungAn) return { ok: false, grund: "aus" };
  if (!stilleFlowSpaltenDa(db)) return { ok: false, grund: "keine-spalten" };
  const sitzung = kontoSitzungDesBrowsers(k, c, jetzt);
  if (!sitzung) return { ok: false, grund: "keine-sitzung" };
  // Anmeldung per Code (Paket 15): kein Weg zum Anbieter, ein Code legt nie einen Zugang in einem Fach ohne Zuordnung an
  if (sitzung.perCode) return { ok: false, grund: "code" };
  if (!uuidBekannt(k.roh, sitzung.personId, sitzung)) return { ok: false, grund: "ohne-uuid" };
  if (!stilleVersuchErlaubt(k, sitzung.idHash, jetzt)) return { ok: false, grund: "pause" };
  return { ok: true, k, sitzung };
}

/** Kennzeichnet die gerade angelegte Flow-Zeile als stille Anmeldung: Rücksprung (eigenes Fach, fester Pfad) und erwartete Person */
export function merkeStilleFlow(db: DatabaseSync, flowId: string, fach: string, personId: string) {
  db.prepare("UPDATE oidc_flows SET stille = 1, ruecksprung_fach = ?, ruecksprung_pfad = ?, erwartete_person = ? WHERE id = ?").run(fach, STILLE_RUECKSPRUNG_PFADE[0], personId, flowId);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Rückkehr

/** Die Spalten der stillen Anmeldung einer Flow-Zeile (fehlen sie in der Tabelle, sind sie undefined) */
export interface StilleFlowSpalten {
  stille?: number | null;
  ruecksprung_fach?: string | null;
  ruecksprung_pfad?: string | null;
  erwartete_person?: string | null;
}

/** Ist diese Flow-Zeile eine stille Anmeldung? */
export const istStilleFlow = (flow: StilleFlowSpalten): boolean => flow.stille === 1;

export type StilleRueckkehr =
  | { art: "ok"; k: KontoKontext; sitzung: GeladeneKontoSitzung; erwartet: string }
  /** die mitgesendete Konto-Sitzung gehört nicht (mehr) zur erwarteten Person, oder es gibt keine: keine Fach-Sitzung, die andere Konto-Sitzung bleibt unberührt */
  | { art: "person" }
  /** sonst nicht möglich (Schalter aus, Rücksprung außerhalb des festen Bereichs, erwartete Person fehlt) */
  | { art: "nein" };

/**
 * Erste Prüfung im Callback einer stillen Flow-Zeile, vor dem Austausch des Codes: Gehört die im Callback mitgesendete Konto-Sitzung noch zur
 * erwarteten Person? Auf einem Schul-iPad kann innerhalb der Flow-Dauer das Kind wechseln (A startet, B meldet sich an): Die IServ-Sitzung
 * gehört dann noch zu A, die Claims passen, und es entstünde ein Browser mit Konto-Sitzung B und frischer Fach-Sitzung für A.
 * Der Rücksprung gilt nur im eigenen Fach und auf einem festen Pfad (eine veränderte Zeile bricht ab).
 */
export function stilleRueckkehrPruefen(db: DatabaseSync, secure: boolean, c: Context, flow: StilleFlowSpalten, env: Umgebung = process.env): StilleRueckkehr {
  const k = kontoKontext(db, secure, env);
  if (!k || !k.sitzungAn) return { art: "nein" };
  if (flow.ruecksprung_fach !== k.fach || !flow.ruecksprung_pfad || !STILLE_RUECKSPRUNG_PFADE.includes(flow.ruecksprung_pfad)) return { art: "nein" };
  if (!flow.erwartete_person) return { art: "nein" };
  const sitzung = kontoSitzungDesBrowsers(k, c);
  if (!sitzung) return { art: "person" };
  const erwartet = zielPerson(k.roh, flow.erwartete_person);
  return sitzung.personId === erwartet ? { art: "ok", k, sitzung, erwartet } : { art: "person" };
}

/**
 * Zweite Prüfung im Callback: Passt die Identität aus den Claims zur erwarteten Konto-Person?
 *   „ok“           die Claims gehören nachweislich zu ihr (gleiche iserv_uuid in einer ihrer Kennungen, oder sie hat noch gar keine Kennung und die
 *                  uuid ist die ihrer Konto-Sitzung und gehört keiner anderen Person)
 *   „nein“         nicht entscheidbar (uuid fehlt in den Claims, oder die Person hat keine Kennung mit uuid): keine stille Anmeldung und keine
 *                  Auto-Verknüpfung, das Fach meldet normal an; die Konto-Sitzung bleibt stehen (kein Widerspruch)
 *   „widerspruch“  andere IServ-Person als erwartet (anderer Mensch im IServ-Browser, Geschwister, Vorperson nicht abgemeldet): nichts wird
 *                  verknüpft, der Aufrufer meldet die Person aus den Claims normal an und löscht die alte Konto-Sitzung
 * Die uuid ist der harte Schlüssel (hat die Person in Fach A schon eine Kennung, genügt „noch keine Kennung“ nicht, dann entscheidet allein
 * sie). Groß- und Kleinschreibung der uuid zählen nicht.
 */
export function stilleIdentitaetUrteil(k: KontoKontext, erwartet: string, claimsUuid: string | null, sitzungUuid: string | null): "ok" | "nein" | "widerspruch" {
  const uuid = claimsUuid?.trim().toLowerCase() || null;
  if (!uuid) return "nein";
  const kennungen = alle<{ person_id: string; iserv_uuid: string | null }>(k.roh, "SELECT person_id, iserv_uuid FROM konto__identitaet");
  const eigene = kennungen.filter((i) => zielPerson(k.roh, i.person_id) === erwartet);
  const gleich = (a: string | null, b: string) => a !== null && a.trim().toLowerCase() === b;
  if (eigene.some((i) => gleich(i.iserv_uuid, uuid))) return "ok";
  // die uuid gehört einer anderen Person: anderer Mensch
  if (kennungen.some((i) => gleich(i.iserv_uuid, uuid) && zielPerson(k.roh, i.person_id) !== erwartet)) return "widerspruch";
  if (eigene.some((i) => i.iserv_uuid !== null)) return "widerspruch";
  // sie hat Kennungen, aber keine mit uuid: die Konto-Identität lässt keinen Schluss zu
  if (eigene.length) return "nein";
  // noch keine Kennung irgendwo: nur die uuid der Konto-Sitzung selbst zählt
  const ausSitzung = sitzungUuid?.trim().toLowerCase() || null;
  if (!ausSitzung) return "nein";
  return ausSitzung === uuid ? "ok" : "widerspruch";
}

/** Gehören zwei Konto-Personen (nach Zusammenführungen) zur selben Zielperson? */
export function istDiePerson(k: KontoKontext, a: string, b: string): boolean {
  return zielPerson(k.roh, a) === zielPerson(k.roh, b);
}
