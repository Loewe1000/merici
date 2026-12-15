// MCP-Schlüssel der Konto-Person für alle Fächer (Plan einheitliche Anmeldung, Paket 17.6): Tabelle konto__mcp_schluessel, Präfix mmg_, gespeichert nur als
// SHA-256, höchstens 5 gültige je Person. Dazu der Beleg, mit dem der gemeinsame MCP-Server (mcp/gesamt.ts, Wurzel-Fach) ein Fach unter /<fach>/mcp
// aufruft.
//
// Ein Schlüssel sagt nur, wer fragt, für welche Fächer und mit welchen Bereichen. Ob die Person dort etwas darf, entscheidet bei jedem Aufruf das Fach
// selbst (Rolle „MCP“, Lehrkraft, Sperre: mcp/access.ts authenticateIntern). Ungültig wird er durch Widerruf, Sperre der Person (konto/operationen.ts
// sperren), Trennen, Löschen der Person und den Entzug der Rolle „MCP“ in allen seinen Fächern; mit KONTO_MCP_ABLAUF auch 90 Tage nach der letzten
// Benutzung. Nichts davon macht einen Schlüssel später wieder gültig.
//
// Ohne Laufzeit-Import von @app.

import crypto from "node:crypto";
import { HttpError } from "../errors.ts";
import { BELEG_FRIST_MS, gleichZeitkonstant, internesGeheimnis } from "../kennzahlen/intern.ts";
import { MCP_BEREICHE, MCP_GESAMT_MAX, type McpBereich, type McpGesamtSchluessel } from "../../src/shared/mcp-gesamt-types.ts";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { mcpAblaufAktiv, mcpAblaufGrenze, mcpSchluesselAbgelaufen } from "./mcp-ablauf.ts";
import { zielPerson } from "./personen.ts";

type Umgebung = Record<string, string | undefined>;

export const MCP_GESAMT_PRAEFIX = "mmg_";
/** widerrufene Schlüssel bleiben so lange als Zeile stehen (wie das Protokoll), dann löscht sie der Aufräumlauf */
const WIDERRUFEN_TAGE = 180;
const TAG = 24 * 60 * 60 * 1000;
const FACH_NAME = /^[a-z]{2,20}$/;

const sha256 = (text: string) => crypto.createHash("sha256").update(text).digest("hex");
const iso = (ms: number) => new Date(ms).toISOString();

interface Zeile {
  id: string;
  person_id: string;
  hash: string;
  scopes: string;
  faecher: string;
  name: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export const liesBereiche = (text: string): McpBereich[] => MCP_BEREICHE.filter((b) => text.split(",").includes(b));
const liesFaecher = (text: string): string[] => [...new Set(text.split(",").filter((f) => FACH_NAME.test(f)))];

const alsInfo = (z: Zeile): McpGesamtSchluessel => ({
  id: z.id, name: z.name, bereiche: liesBereiche(z.scopes), faecher: liesFaecher(z.faecher), angelegt: z.created_at, zuletzt: z.last_used_at,
});

/** Widerruft abgelaufene Schlüssel (einer Person oder aller). Nur mit KONTO_MCP_ABLAUF. */
function widerrufeAbgelaufene(roh: KontoRoh, jetzt: number, env?: Umgebung, person?: string): void {
  if (!mcpAblaufAktiv(env)) return;
  const sql = `UPDATE konto__mcp_schluessel SET revoked_at = ? WHERE revoked_at IS NULL AND COALESCE(last_used_at, created_at) <= ?${person ? " AND person_id = ?" : ""}`;
  schreibe(roh, sql, iso(jetzt), mcpAblaufGrenze(jetzt), ...(person ? [person] : []));
}

/** gültige Schlüssel der Person, neueste zuerst */
export function listeMcpSchluessel(roh: KontoRoh, person: string, opt: { jetzt?: number; env?: Umgebung } = {}): McpGesamtSchluessel[] {
  widerrufeAbgelaufene(roh, opt.jetzt ?? Date.now(), opt.env, person);
  return alle<Zeile>(roh, "SELECT * FROM konto__mcp_schluessel WHERE person_id = ? AND revoked_at IS NULL ORDER BY created_at DESC, id", person).map(alsInfo);
}

/** Prüft Name, Fächer und Bereiche einer Anfrage (400 bei Unsinn) */
export function pruefeSchluesselWunsch(body: Record<string, unknown>): { name: string; faecher: string[]; bereiche: McpBereich[] } {
  const name = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim() : "";
  if (name.length < 1 || name.length > 60) throw new HttpError(400, "Bezeichnung: bitte 1 bis 60 Zeichen.");
  const f = body.faecher;
  if (!Array.isArray(f) || f.length === 0 || f.length > 20 || !f.every((x): x is string => typeof x === "string" && FACH_NAME.test(x))) throw new HttpError(400, "Bitte mindestens ein Fach wählen.");
  const b = body.bereiche;
  if (!Array.isArray(b) || b.length === 0 || !b.every((x) => (MCP_BEREICHE as readonly unknown[]).includes(x))) throw new HttpError(400, `Bitte mindestens einen Bereich wählen (${MCP_BEREICHE.join(", ")}).`);
  return { name, faecher: [...new Set(f)], bereiche: MCP_BEREICHE.filter((x) => b.includes(x)) };
}

/** Neuer Schlüssel; der Klartext steht nur in dieser Antwort. Recht, Frische und Rollen prüft der Aufrufer (konto/mcp-schluessel-routen.ts). */
export function legeMcpSchluesselAn(
  roh: KontoRoh, person: string, w: { name: string; faecher: readonly string[]; bereiche: readonly McpBereich[] }, opt: { jetzt?: number; env?: Umgebung } = {},
): { token: string; info: McpGesamtSchluessel } {
  const jetzt = opt.jetzt ?? Date.now();
  return inTransaktion(roh, () => {
    if (eine<{ state: string }>(roh, "SELECT state FROM konto__person WHERE id = ? AND merged_into IS NULL", person)?.state !== "aktiv") throw new HttpError(403, "Für dieses Konto gibt es keinen MCP-Zugang.");
    widerrufeAbgelaufene(roh, jetzt, opt.env, person);
    const gueltig = eine<{ n: number }>(roh, "SELECT count(*) AS n FROM konto__mcp_schluessel WHERE person_id = ? AND revoked_at IS NULL", person)!.n;
    if (gueltig >= MCP_GESAMT_MAX) throw new HttpError(409, `Höchstens ${MCP_GESAMT_MAX} Schlüssel. Bitte erst einen alten widerrufen.`, { code: "zu-viele" });
    const token = MCP_GESAMT_PRAEFIX + crypto.randomBytes(32).toString("base64url");
    const z: Zeile = {
      id: crypto.randomUUID(), person_id: person, hash: sha256(token), scopes: w.bereiche.join(","), faecher: w.faecher.join(","), name: w.name,
      created_at: iso(jetzt), last_used_at: null, revoked_at: null,
    };
    schreibe(roh, "INSERT INTO konto__mcp_schluessel (id, person_id, hash, scopes, faecher, name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", z.id, z.person_id, z.hash, z.scopes, z.faecher, z.name, z.created_at);
    return { token, info: alsInfo(z) };
  });
}

/** Widerruft einen Schlüssel der Person; false, wenn es ihn (bei ihr) nicht gibt */
export function widerrufeMcpSchluessel(roh: KontoRoh, person: string, id: string, jetzt = Date.now()): boolean {
  return Number(schreibe(roh, "UPDATE konto__mcp_schluessel SET revoked_at = ? WHERE id = ? AND person_id = ? AND revoked_at IS NULL", iso(jetzt), id, person).changes) > 0;
}

/** Widerruft alle gültigen Schlüssel der Person (auch beim Sperren und Trennen, in der Transaktion des Aufrufers); liefert ihre Zahl */
export function widerrufeAlleMcpSchluessel(roh: KontoRoh, person: string, jetzt: string = iso(Date.now())): number {
  return Number(schreibe(roh, "UPDATE konto__mcp_schluessel SET revoked_at = ? WHERE person_id = ? AND revoked_at IS NULL", jetzt, person).changes);
}

/**
 * Zusammenführen: Die Schlüssel gehören danach der Zielperson, höchstens fünf bleiben gültig (die zuletzt benutzten). Ist die Zielperson gesperrt,
 * gilt keiner mehr. In der Transaktion des Aufrufers.
 */
export function mcpSchluesselUmhaengen(roh: KontoRoh, ziel: string, weg: string, opt: { gesperrt: boolean; jetzt: string }): void {
  schreibe(roh, "UPDATE konto__mcp_schluessel SET person_id = ? WHERE person_id = ?", ziel, weg);
  if (opt.gesperrt) { widerrufeAlleMcpSchluessel(roh, ziel, opt.jetzt); return; }
  schreibe(
    roh,
    `UPDATE konto__mcp_schluessel SET revoked_at = ? WHERE id IN
       (SELECT id FROM konto__mcp_schluessel WHERE person_id = ? AND revoked_at IS NULL ORDER BY COALESCE(last_used_at, created_at) DESC, id LIMIT -1 OFFSET ?)`,
    opt.jetzt, ziel, MCP_GESAMT_MAX,
  );
}

/**
 * Rolle „MCP“ in einem Fach entzogen: Das Fach fällt aus allen Schlüsseln der Person, ein Schlüssel ohne Fach ist widerrufen. Wie bei den Schlüsseln des
 * Fachs lebt nach einer erneuten Vergabe kein alter Zugang wieder auf. Ohne Tabelle (Konto-Schicht nie eingeschaltet) ohne Wirkung.
 */
export function nimmFachAusMcpSchluesseln(roh: KontoRoh, fach: string, userId: string, jetzt = Date.now()): void {
  if (!eine(roh, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'konto__mcp_schluessel'")) return;
  const z = eine<{ person_id: string }>(roh, "SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", fach, userId);
  if (!z) return;
  for (const s of alle<Zeile>(roh, "SELECT * FROM konto__mcp_schluessel WHERE person_id = ? AND revoked_at IS NULL", zielPerson(roh, z.person_id))) {
    const faecher = liesFaecher(s.faecher);
    if (!faecher.includes(fach)) continue;
    const rest = faecher.filter((f) => f !== fach);
    if (rest.length) schreibe(roh, "UPDATE konto__mcp_schluessel SET faecher = ? WHERE id = ?", rest.join(","), s.id);
    else schreibe(roh, "UPDATE konto__mcp_schluessel SET revoked_at = ? WHERE id = ?", iso(jetzt), s.id);
  }
}

/** Aufräumlauf: abgelaufene widerrufen, seit 180 Tagen widerrufene löschen */
export function bereinigeMcpSchluessel(roh: KontoRoh, jetzt: number, env?: Umgebung): void {
  widerrufeAbgelaufene(roh, jetzt, env);
  schreibe(roh, "DELETE FROM konto__mcp_schluessel WHERE revoked_at < ?", iso(jetzt - WIDERRUFEN_TAGE * TAG));
}

export interface McpGesamtZugang { id: string; person: string; faecher: string[]; bereiche: McpBereich[] }

/**
 * Prüft „Authorization: Bearer mmg_…“: Hash bekannt, nicht widerrufen, nicht abgelaufen (nur mit KONTO_MCP_ABLAUF), Person aktiv. Sonst null.
 * „Zuletzt benutzt“ wird höchstens einmal pro Minute geschrieben.
 */
export function pruefeMcpSchluessel(roh: KontoRoh, kopf: string | undefined, opt: { jetzt?: number; env?: Umgebung } = {}): McpGesamtZugang | null {
  const m = /^Bearer\s+(\S+)$/i.exec(kopf?.trim() ?? "");
  if (!m || m[1]!.length > 200 || !m[1]!.startsWith(MCP_GESAMT_PRAEFIX)) return null;
  const hash = sha256(m[1]!);
  const z = eine<Zeile & { state: string }>(
    roh, "SELECT s.*, p.state FROM konto__mcp_schluessel s JOIN konto__person p ON p.id = s.person_id WHERE s.hash = ? AND s.revoked_at IS NULL AND p.merged_into IS NULL", hash,
  );
  if (!z || z.state !== "aktiv" || !gleichZeitkonstant(z.hash, hash)) return null;
  const jetzt = opt.jetzt ?? Date.now();
  if (mcpAblaufAktiv(opt.env) && mcpSchluesselAbgelaufen(z, jetzt)) { widerrufeAbgelaufene(roh, jetzt, opt.env, z.person_id); return null; }
  if (!z.last_used_at || jetzt - Date.parse(z.last_used_at) > 60_000) schreibe(roh, "UPDATE konto__mcp_schluessel SET last_used_at = ? WHERE id = ?", iso(jetzt), z.id);
  return { id: z.id, person: z.person_id, faecher: liesFaecher(z.faecher), bereiche: liesBereiche(z.scopes) };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Beleg des gemeinsamen MCP-Servers für ein Fach: Person, Schlüssel-id, Bereiche, Ziel-Fach, Ablauf nach 60 Sekunden. Eigener Zweck im Schlüssel der
// Signatur: Ein Beleg der Kennzahlen oder der Verwaltung gilt hier nie. Er trägt seinen Inhalt selbst (base64url.JSON + Punkt + Siegel).

export interface McpBeleg { person: string; schluessel: string; bereiche: McpBereich[]; fach: string }

const siegel = (geheimnis: string, text: string) =>
  crypto.createHmac("sha256", crypto.createHmac("sha256", geheimnis).update("mcp-beleg").digest()).update(text).digest("hex");

/** Stellt einen Beleg aus; null ohne Geheimnis (KONTO_INTERN) */
export function bildeMcpBeleg(b: McpBeleg, env: Umgebung = process.env, jetzt: number = Date.now()): string | null {
  const geheimnis = internesGeheimnis(env);
  if (!geheimnis) return null;
  const text = Buffer.from(JSON.stringify(["mcp1", b.person, b.schluessel, b.bereiche, b.fach, jetzt + BELEG_FRIST_MS])).toString("base64url");
  return `${text}.${siegel(geheimnis, text)}`;
}

/** Liest einen Beleg für `fach`; null, wenn er falsch, fremd oder abgelaufen ist (oder kein Geheimnis gesetzt ist) */
export function liesMcpBeleg(beleg: string | undefined, fach: string, env: Umgebung = process.env, jetzt: number = Date.now()): McpBeleg | null {
  const geheimnis = internesGeheimnis(env);
  const m = geheimnis && beleg && beleg.length <= 1000 ? /^([\w-]+)\.([0-9a-f]{64})$/.exec(beleg) : null;
  if (!m || !gleichZeitkonstant(m[2]!, siegel(geheimnis!, m[1]!))) return null;
  let inhalt: unknown;
  try { inhalt = JSON.parse(Buffer.from(m[1]!, "base64url").toString("utf8")); } catch { return null; }
  if (!Array.isArray(inhalt) || inhalt[0] !== "mcp1") return null;
  const [, person, schluessel, bereiche, ziel, ablauf] = inhalt as unknown[];
  if (typeof person !== "string" || !person || typeof schluessel !== "string" || !schluessel || !Array.isArray(bereiche) || ziel !== fach || typeof ablauf !== "number") return null;
  if (jetzt > ablauf || ablauf - jetzt > BELEG_FRIST_MS + 5_000) return null;
  return { person, schluessel, bereiche: MCP_BEREICHE.filter((b) => bereiche.includes(b)), fach };
}

/** Zeile der Person in diesem Fach (zweiter Anmeldeweg in mcp/access.ts) */
export function fachZeileDerPerson(roh: KontoRoh, person: string, fach: string): { user_id: string } | undefined {
  return roh.prepare("SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?").get(person, fach) as { user_id: string } | undefined;
}
