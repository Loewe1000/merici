// (Kern, für alle Apps) Anhänge an „Aufgabentyp vorschlagen“: PDFs und Bilder, die eine Lehrkraft mitschickt.
//
// Ablauf: Die Oberfläche lädt jede Datei einzeln hoch (POST /api/reports/suggestions/attachments, JSON mit Base64, weil die
// Anfrageprüfung nur JSON annimmt). Die Datei liegt dann „offen“ (report_id NULL) bei der Lehrkraft. Beim Absenden des Vorschlags
// nennt die Oberfläche die IDs; der Server hängt nur eigene, offene Anhänge an (höchstens MAX_ATTACHMENTS_PER_SUGGESTION).
// Offene Anhänge, die nie abgeschickt wurden, löscht purgeOpenAttachments nach OPEN_KEEP_HOURS.
//
// Ablage: BLOB in der Tabelle report_attachments (wie die Werkstatt-Bilder), keine Dateien im Container, kein externer Dienst.
// Wird der Vorschlag gelöscht, gehen die Anhänge mit (ON DELETE CASCADE), ebenso beim Löschen des Kontos.
// Dateiart: nur nach den ersten Bytes (sniffAttachment), nie nach Endung oder Content-Type des Geräts.
// Lesen dürfen Admins (alle Anhänge) und die Lehrkraft, die ihn hochgeladen hat; alle anderen bekommen 404.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { HttpError } from "./errors.ts";
import type { ReportAttachment, ReportAttachmentMime } from "../src/shared/reports.ts";

/** höchstens so groß je Datei */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
/** höchstens so viele Anhänge je Vorschlag */
export const MAX_ATTACHMENTS_PER_SUGGESTION = 5;
/** höchstens so viele offene (noch nicht abgeschickte) Anhänge je Person */
export const MAX_OPEN_ATTACHMENTS = 10;
/** offene Anhänge werden nach so vielen Stunden gelöscht */
export const OPEN_KEEP_HOURS = 24;
/** Dateiname höchstens so lang (Zeichen) */
export const ATTACHMENT_NAME_MAX = 120;
/** Größe der JSON-Anfrage beim Hochladen: Base64 (4/3) plus Name und Rahmen */
export const ATTACHMENT_REQUEST_BYTES = Math.ceil(MAX_ATTACHMENT_BYTES * 4 / 3) + 64 * 1024;
/** Pfad des Uploads (für die Größengrenze der Anfrage in server/app.ts der Apps) */
export const ATTACHMENT_UPLOAD_PATH = "/api/reports/suggestions/attachments";

type Db = DatabaseSync;

/** Tabelle anlegen (rein additiv, idempotent, bei jedem Öffnen). Erst wenn es reports gibt (alte Schema-Stufen in Tests). */
export function ensureSuggestionAttachmentSchema(db: Db): void {
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'reports'").get()) return;
  db.exec(`
    CREATE TABLE IF NOT EXISTS report_attachments (
      id          TEXT PRIMARY KEY,
      report_id   TEXT REFERENCES reports(id) ON DELETE CASCADE,
      owner_id    TEXT REFERENCES users(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      mime        TEXT NOT NULL,
      bytes       INTEGER NOT NULL,
      data        BLOB NOT NULL,
      created_at  TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS report_attachments_report ON report_attachments(report_id);
    CREATE INDEX IF NOT EXISTS report_attachments_owner ON report_attachments(owner_id, report_id);
  `);
}

/** Dateiart an den ersten Bytes erkennen */
export function sniffAttachment(bytes: Uint8Array): ReportAttachmentMime | null {
  const eq = (offset: number, sig: number[]) => bytes.length >= offset + sig.length && sig.every((b, i) => bytes[offset + i] === b);
  const ascii = (offset: number, text: string) => eq(offset, [...text].map((ch) => ch.charCodeAt(0)));
  if (bytes.length < 12) return null;
  if (ascii(0, "%PDF-")) return "application/pdf";
  if (eq(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (eq(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return "image/webp";
  if (ascii(0, "GIF87a") || ascii(0, "GIF89a")) return "image/gif";
  // HEIC/HEIF (iPhone-Fotos): ISO-Box „ftyp“ mit einer HEIF-Marke als Haupt- oder verträgliche Marke
  if (ascii(4, "ftyp")) {
    const size = ((bytes[0]! << 24) | (bytes[1]! << 16) | (bytes[2]! << 8) | bytes[3]!) >>> 0;
    const end = Math.min(bytes.length, size >= 16 ? size : 16, 256);
    const brands: string[] = [];
    for (let i = 8; i + 4 <= end; i += 4) if (i !== 12) brands.push(String.fromCharCode(bytes[i]!, bytes[i + 1]!, bytes[i + 2]!, bytes[i + 3]!));
    if (brands.some((brand) => HEIF_BRANDS.has(brand))) return "image/heic";
  }
  return null;
}
const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);

const EXTENSION: Record<ReportAttachmentMime, string> = {
  "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/heic": "heic",
};

/** Dateiname vom Gerät säubern: nur der letzte Pfadteil, keine Steuer- und Sonderzeichen, Endung passend zur erkannten Art */
export function cleanFileName(raw: unknown, mime: ReportAttachmentMime): string {
  let name = typeof raw === "string" ? raw : "";
  name = name.split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  name = name.normalize("NFC").replace(/[\u0000-\u001F\u007F"<>|:*?\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
  const ext = EXTENSION[mime];
  const dot = name.lastIndexOf(".");
  let stem = (dot >= 0 ? name.slice(0, dot) : name).replace(/^\.+/, "").trim();
  if (!stem) stem = mime === "application/pdf" ? "Dokument" : "Bild";
  stem = [...stem].slice(0, ATTACHMENT_NAME_MAX - ext.length - 1).join("");
  return `${stem}.${ext}`;
}

interface AttachmentRow { id: string; report_id: string | null; owner_id: string | null; name: string; mime: string; bytes: number; created_at: string }
const COLUMNS = "id, report_id, owner_id, name, mime, bytes, created_at";
const info = (row: AttachmentRow): ReportAttachment => ({ id: row.id, name: row.name, mime: row.mime as ReportAttachmentMime, bytes: row.bytes });

/** offene Anhänge löschen, die älter als OPEN_KEEP_HOURS sind */
export function purgeOpenAttachments(db: Db, now = Date.now()): number {
  const cutoff = new Date(now - OPEN_KEEP_HOURS * 60 * 60 * 1000).toISOString();
  return Number(db.prepare("DELETE FROM report_attachments WHERE report_id IS NULL AND created_at < ?").run(cutoff).changes);
}

/** neue Datei speichern (noch ohne Vorschlag); `data` = Base64 (mit oder ohne data:-Vorspann) */
export function storeOpenAttachment(db: Db, ownerId: string, input: { name: unknown; data: unknown }): ReportAttachment {
  if (typeof input.data !== "string" || !input.data) throw new HttpError(400, "Es fehlt die Datei.");
  const base64 = input.data.replace(/^data:[^,]*,/, "");
  if (base64.length > Math.ceil(MAX_ATTACHMENT_BYTES * 4 / 3) + 16) throw new HttpError(413, tooBig());
  if (!/^[A-Za-z0-9+/_-]*={0,2}$/.test(base64)) throw new HttpError(400, "Die Datei ist beschädigt.");
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length === 0) throw new HttpError(400, "Die Datei ist leer.");
  if (bytes.length > MAX_ATTACHMENT_BYTES) throw new HttpError(413, tooBig());
  const mime = sniffAttachment(bytes);
  if (!mime) throw new HttpError(415, "Bitte nur PDFs oder Bilder (PNG, JPEG, WebP, GIF, HEIC) anhängen.");
  purgeOpenAttachments(db);
  const open = (db.prepare("SELECT COUNT(*) AS n FROM report_attachments WHERE owner_id = ? AND report_id IS NULL").get(ownerId) as { n: number }).n;
  if (open >= MAX_OPEN_ATTACHMENTS) throw new HttpError(429, "Du hast gerade schon sehr viele Dateien hochgeladen. Schick den Vorschlag ab oder versuch es morgen wieder.");
  const row: AttachmentRow = {
    id: crypto.randomBytes(12).toString("base64url"), report_id: null, owner_id: ownerId, name: cleanFileName(input.name, mime), mime, bytes: bytes.length, created_at: new Date().toISOString(),
  };
  db.prepare("INSERT INTO report_attachments (id, report_id, owner_id, name, mime, bytes, data, created_at) VALUES (?, NULL, ?, ?, ?, ?, ?, ?)")
    .run(row.id, row.owner_id, row.name, row.mime, row.bytes, bytes, row.created_at);
  return info(row);
}
const tooBig = () => `Die Datei ist größer als ${MAX_ATTACHMENT_BYTES / 1024 / 1024} MB. Bitte verkleinere sie.`;

/** eigenen, noch offenen Anhang wieder entfernen (abgeschickte bleiben beim Vorschlag) */
export function deleteOpenAttachment(db: Db, ownerId: string, id: string): void {
  const result = db.prepare("DELETE FROM report_attachments WHERE id = ? AND owner_id = ? AND report_id IS NULL").run(id, ownerId);
  if (!result.changes) throw new HttpError(404, "Diese Datei gibt es nicht (mehr).");
}

/** IDs aus der Anfrage prüfen: Liste, höchstens MAX_ATTACHMENTS_PER_SUGGESTION, alle eigen und offen. Vor dem Speichern aufrufen. */
export function parseAttachmentIds(db: Db, ownerId: string, raw: unknown): string[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw) || raw.some((id) => typeof id !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(id))) throw new HttpError(400, "Die Anhänge sind ungültig.");
  const ids = [...new Set(raw as string[])];
  if (ids.length > MAX_ATTACHMENTS_PER_SUGGESTION) throw new HttpError(400, `Höchstens ${MAX_ATTACHMENTS_PER_SUGGESTION} Dateien je Vorschlag.`);
  for (const id of ids) {
    const row = db.prepare("SELECT 1 FROM report_attachments WHERE id = ? AND owner_id = ? AND report_id IS NULL").get(id, ownerId);
    if (!row) throw new HttpError(400, "Eine Datei ist nicht mehr da. Bitte lade sie noch einmal hoch.");
  }
  return ids;
}

/** geprüfte offene Anhänge an den gespeicherten Vorschlag hängen */
export function linkAttachments(db: Db, ownerId: string, reportId: string, ids: string[]): void {
  const stmt = db.prepare("UPDATE report_attachments SET report_id = ? WHERE id = ? AND owner_id = ? AND report_id IS NULL");
  for (const id of ids) stmt.run(reportId, id, ownerId);
}

/** Anhänge je Vorschlag (für die Liste der Rückmeldungen), in Reihenfolge des Hochladens */
export function attachmentsFor(db: Db, reportIds: string[]): Map<string, ReportAttachment[]> {
  const out = new Map<string, ReportAttachment[]>();
  if (!reportIds.length || !db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'report_attachments'").get()) return out;
  for (let i = 0; i < reportIds.length; i += 400) {
    const part = reportIds.slice(i, i + 400);
    const rows = db.prepare(`SELECT ${COLUMNS} FROM report_attachments WHERE report_id IN (${part.map(() => "?").join(",")}) ORDER BY created_at, id`).all(...part) as unknown as AttachmentRow[];
    for (const row of rows) {
      const list = out.get(row.report_id!) ?? [];
      list.push(info(row));
      out.set(row.report_id!, list);
    }
  }
  return out;
}

/** Datei ausliefern: Admins alles, sonst nur eigene Anhänge (404 statt 403: es soll nicht erkennbar sein, ob es sie gibt) */
export function attachmentResponse(db: Db, id: string, viewer: { id: string; admin: boolean }, download: boolean): Response {
  const row = db.prepare("SELECT owner_id, name, mime, data FROM report_attachments WHERE id = ?").get(id) as { owner_id: string | null; name: string; mime: string; data: Uint8Array } | undefined;
  if (!row || (!viewer.admin && row.owner_id !== viewer.id)) throw new HttpError(404, "Diese Datei gibt es nicht.");
  // Nur Bilder, die Browser sicher darstellen, gehen inline. PDF (der eingebaute Betrachter läuft mit der Berechtigung
  // der Seite, auf der er geöffnet wird, und eine „sandbox“-CSP verhindert ihn) und HEIC (zeigen die meisten Browser nicht an)
  // werden immer heruntergeladen: Sicherheitsabnahme vor der Konto-Sitzung, Punkt 1
  const inline = !download && row.mime !== "image/heic" && row.mime !== "application/pdf";
  const ascii = row.name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": row.mime,
      "Content-Length": String(row.data.byteLength),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(row.name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // alles abgeschottet wie die Werkstatt-Bilder, auch PDFs (sie werden nur noch heruntergeladen, nie im Betrachter unter unserer Adresse geöffnet)
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}

/** Inhalt eines Anhangs für MCP (nur Admins, nur an einen Vorschlag gehängte Dateien): Bilder als Bild, PDF und HEIC
 *  als eingebettete Datei. Der Dateiname ist Fremdtext der Lehrkraft. */
export type AttachmentMcpContent =
  | { type: "image"; data: string; mimeType: string }
  | { type: "resource"; resource: { uri: string; mimeType: string; blob: string } };

export function attachmentForMcp(db: Db, id: string): { info: ReportAttachment; reportId: string; content: AttachmentMcpContent } {
  const row = db.prepare("SELECT id, report_id, name, mime, bytes, data FROM report_attachments WHERE id = ? AND report_id IS NOT NULL").get(id) as (AttachmentRow & { data: Uint8Array }) | undefined;
  if (!row) throw new HttpError(404, "Diese Datei gibt es nicht (IDs stehen bei rueckmeldungen_lesen unter anhaenge).");
  const data = Buffer.from(row.data).toString("base64");
  // Bildformate, die Sprachmodelle direkt ansehen können; HEIC und PDF gehen als Datei mit
  const viewable = row.mime === "image/png" || row.mime === "image/jpeg" || row.mime === "image/webp" || row.mime === "image/gif";
  const content: AttachmentMcpContent = viewable
    ? { type: "image", data, mimeType: row.mime }
    : { type: "resource", resource: { uri: `anhang:${row.id}`, mimeType: row.mime, blob: data } };
  return { info: info(row), reportId: row.report_id!, content };
}
