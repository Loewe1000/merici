// Ablauf der MCP-Schlüssel (Plan einheitliche Anmeldung, 2.3 „Entzug überall“, Paket 6d). Ein Schlüssel ist der eine Zugang, den
// Abmelden, Konto-Rückbau und Rollenwechsel nicht beenden. Deshalb:
//
//   - Ein Schlüssel läuft 90 Tage nach `last_used_at` ab, ein nie benutzter 90 Tage nach `created_at`.
//   - Ein neuer Schlüssel entsteht nur nach frischer Anmeldung: Die Fach-Sitzung der Anfrage ist jünger als 15 Minuten.
//     Ein XSS mit einer alten Sitzung kann so keinen dauerhaften Schlüssel ausleiten (Plan 5.1, R12).
//
// Alles hier gilt nur mit KONTO_MCP_ABLAUF=an (Standard aus, dann verhält sich alles wie vorher). Ohne Laufzeit-Import von @app: nur
// node:sqlite und node:crypto. Abgelaufene Schlüssel werden widerrufen (revoked_at), nicht gelöscht: Das Protokoll (mcp_audit) behält
// den Bezug, und ein abgelaufener Schlüssel wird nie wieder gültig.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { kontoMcpAblaufAn } from "./schalter.ts";

const TAG = 24 * 60 * 60 * 1000;
export const MCP_ABLAUF_TAGE = 90;
export const MCP_FRISCH_MINUTEN = 15;

type Umgebung = Record<string, string | undefined>;

/** Gilt der Ablauf in dieser Umgebung? (Schalter KONTO_MCP_ABLAUF, Standard aus) */
export const mcpAblaufAktiv = (env: Umgebung = process.env): boolean => kontoMcpAblaufAn(env);

/** Zeitpunkt, ab dem ein Schlüssel mit dieser letzten Benutzung (oder Erzeugung) abgelaufen ist (ISO) */
export const mcpAblaufGrenze = (jetzt: number): string => new Date(jetzt - MCP_ABLAUF_TAGE * TAG).toISOString();

/** Ist der Schlüssel abgelaufen? Maßgeblich ist die letzte Benutzung, bei nie benutzten die Erzeugung. Unlesbare Zeit gilt als abgelaufen. */
export function mcpSchluesselAbgelaufen(zeile: { created_at: string; last_used_at: string | null }, jetzt: number): boolean {
  const stand = Date.parse(zeile.last_used_at ?? zeile.created_at);
  return !Number.isFinite(stand) || jetzt - stand >= MCP_ABLAUF_TAGE * TAG;
}

/** Widerruft alle abgelaufenen Schlüssel (einer Person oder aller). Gibt die Zahl der widerrufenen zurück. Schalter aus: nichts. */
export function widerrufeAbgelaufeneSchluessel(db: DatabaseSync, opt: { userId?: string; jetzt?: number; env?: Umgebung } = {}): number {
  if (!mcpAblaufAktiv(opt.env)) return 0;
  const jetzt = opt.jetzt ?? Date.now();
  const grenze = mcpAblaufGrenze(jetzt);
  const sql = `UPDATE mcp_tokens SET revoked_at = ? WHERE revoked_at IS NULL AND COALESCE(last_used_at, created_at) <= ?${opt.userId ? " AND user_id = ?" : ""}`;
  const params = opt.userId ? [new Date(jetzt).toISOString(), grenze, opt.userId] : [new Date(jetzt).toISOString(), grenze];
  return Number(db.prepare(sql).run(...params).changes);
}

/** Wann wurde die Fach-Sitzung mit diesem Cookie-Wert angelegt? null: unbekannt, abgelaufen oder kein Cookie. */
export function fachSitzungAngelegt(db: DatabaseSync, cookieWert: string | undefined, jetzt = Date.now()): string | null {
  if (!cookieWert || cookieWert.length > 200) return null;
  const hash = crypto.createHash("sha256").update(cookieWert).digest("hex");
  const zeile = db.prepare("SELECT created_at, expires_at FROM sessions WHERE id_hash = ?").get(hash) as { created_at: string; expires_at: string } | undefined;
  if (!zeile || Date.parse(zeile.expires_at) <= jetzt) return null;
  return zeile.created_at;
}

/** Ist eine Sitzung, angelegt zu `angelegt`, jünger als 15 Minuten (und nicht aus der Zukunft)? */
export function frischAngemeldet(angelegt: string | null | undefined, jetzt = Date.now()): boolean {
  if (!angelegt) return false;
  const stand = Date.parse(angelegt);
  return Number.isFinite(stand) && stand <= jetzt + 60_000 && jetzt - stand < MCP_FRISCH_MINUTEN * 60_000;
}

export const FRISCH_HINWEIS = "Zur Sicherheit brauchst du für einen neuen MCP-Schlüssel eine frische Anmeldung. Bitte melde dich ab, wieder an und versuch es dann gleich nochmal.";
