// Prüfspur des Kontos: nur Ereignisse (Zusammenführen, Trennen, Sperren, geänderte Kennung), nie ein Eintrag je Anmeldung.
// Nur Konto-IDs (person_id: die betroffene, von_person_id: die handelnde Person), der Fachname und eine Zahl: keine Fach-user_id, keine Namen, keine
// Schlüsselwerte. Beide IDs werden beim Löschen der Person NULL (Löschkette, Aufräumlauf). von_person_id hat drei Zustände: eine Konto-Person, der feste
// Wert `system` (automatischer Lauf oder Betreiberwerkzeug) und NULL (nicht erfasst: ältere Einträge und Vorgänge, deren Person nicht bekannt ist).
// Beim Zusammenführen bleiben beide IDs an der aufgegebenen Person stehen, erst das Anzeigen folgt merged_into (zielPerson).
// Frist 180 Tage (Aufräumlauf, Plan 5.1, kommt mit dem Aufräumen der Konto-Sitzungen).

import { AENDERUNGS_ARTEN, AUDIT_ARTEN, AUDIT_UNTERRICHT, type AenderungsArt, type AuditArt } from "../../src/shared/konto-audit-arten.ts";
import { alle, eine, schreibe, type KontoRoh, type Wert } from "./db.ts";

export { AENDERUNGS_ARTEN, AUDIT_ARTEN, type AenderungsArt, type AuditArt };

/** Handelnde Person eines automatischen Laufs oder eines Betreiberwerkzeugs */
export const AUDIT_SYSTEM = "system";

/**
 * Hat die Datei schon die Spalte von_person_id? Sie kommt mit dem nächsten Start dazu (schema.ts). Das Werkzeug und die Löschkette laufen auch auf einer
 * Datei, die seit dem Wechsel des Codes noch kein Start geöffnet hat (Konto-Schicht aus): Dort bleibt die handelnde Person weg, der Vorgang gelingt.
 */
export const auditVonDa = (roh: KontoRoh): boolean => alle<{ name: string }>(roh, "PRAGMA table_info(konto__audit)").some((s) => s.name === "von_person_id");

/** `von`: Konto-Person, die den Vorgang ausgelöst (bei Zweitbestätigung: bestätigt) hat, oder AUDIT_SYSTEM; ohne Angabe „nicht erfasst“ */
export interface AuditAngaben { fach?: string; zahl?: number; zeit?: string; rolle?: string; von?: string | null }

export function kontoAudit(roh: KontoRoh, art: AuditArt, person: string | null, opt: AuditAngaben = {}) {
  const spalten: [string, Wert][] = [["zeit", opt.zeit ?? new Date().toISOString()], ["art", art], ["person_id", person], ["fach", opt.fach ?? null], ["zahl", opt.zahl ?? null]];
  // Spalte rolle (nachgetragen, schema.ts): nur die Einträge zu Rollen je Fach (Rolle) und zu Schuleinstellungen (Schlüssel) tragen sie
  if (opt.rolle !== undefined) spalten.push(["rolle", opt.rolle]);
  if (opt.von && auditVonDa(roh)) spalten.push(["von_person_id", opt.von]);
  schreibe(roh, `INSERT INTO konto__audit (${spalten.map(([s]) => s).join(", ")}) VALUES (${spalten.map(() => "?").join(", ")})`, ...spalten.map(([, w]) => w));
}

/** Aufbewahrung des Protokolls in Tagen (bereinigen.ts) */
export const AUDIT_TAGE = 180;

export interface AuditZeile { id: number; zeit: string; art: AenderungsArt; personId: string | null; fach: string | null; zahl: number | null; rolle: string | null; von: string | null }

/** Das Protokoll zum Lesen (nur Plattform-Admins, die Route prüft das): neueste zuerst, höchstens AUDIT_TAGE zurück, eine Seite und die Zahl aller Treffer;
 *  Vorgänge aus dem Unterricht (AUDIT_UNTERRICHT) fehlen in beidem */
export function leseAudit(roh: KontoRoh, o: { jetztMs: number; tage?: number; art?: AenderungsArt; limit: number; offset: number }): { zeilen: AuditZeile[]; gesamt: number } {
  const ab = new Date(o.jetztMs - Math.min(o.tage ?? AUDIT_TAGE, AUDIT_TAGE) * 86_400_000).toISOString();
  const wo = `zeit >= ? AND art NOT IN (${AUDIT_UNTERRICHT.map(() => "?").join(", ")})${o.art ? " AND art = ?" : ""}`;
  const args: Wert[] = [ab, ...AUDIT_UNTERRICHT, ...(o.art ? [o.art] : [])];
  const gesamt = eine<{ n: number }>(roh, `SELECT count(*) AS n FROM konto__audit WHERE ${wo}`, ...args)!.n;
  const zeilen = alle<AuditZeile>(
    roh, `SELECT id, zeit, art, person_id AS personId, fach, zahl, rolle, ${auditVonDa(roh) ? "von_person_id" : "NULL"} AS von FROM konto__audit WHERE ${wo} ORDER BY zeit DESC, id DESC LIMIT ? OFFSET ?`,
    ...args, o.limit, o.offset,
  );
  return { zeilen, gesamt };
}
