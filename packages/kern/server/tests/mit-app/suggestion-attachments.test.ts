// Anhänge an „Aufgabentyp vorschlagen“ (kern/server/suggestion-attachments.ts): Dateiart nach Inhalt, Größe, Anzahl, Rechte,
// Verknüpfen beim Absenden, Ausliefern nur an Admins und die hochladende Lehrkraft, Aufräumen offener Dateien.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/suggestion-attachments.test.ts   (in einer App; läuft in allen)

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import {
  ATTACHMENT_UPLOAD_PATH, MAX_ATTACHMENT_BYTES, MAX_ATTACHMENTS_PER_SUGGESTION, MAX_OPEN_ATTACHMENTS, OPEN_KEEP_HOURS, attachmentForMcp, cleanFileName, purgeOpenAttachments, sniffAttachment,
} from "../../suggestion-attachments.ts";
import type { ReportAttachment } from "../../../src/shared/reports.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

// kleinste gültige Anfänge der erlaubten Arten (der Server prüft nur die ersten Bytes)
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32, 2)]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([40, 0, 0, 0]), Buffer.from("WEBPVP8 "), Buffer.alloc(24, 3)]);
const GIF = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(32, 4)]);
const PDF = Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n");
const HEIC = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic"), Buffer.from([0, 0, 0, 0]), Buffer.from("mif1heic"), Buffer.alloc(16, 5)]);
const HTML = Buffer.from("<!doctype html><script>alert(1)</script>");

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

/** Admin (Lehrkraft mit Admin-Konto), Lehrkräfte t und t2, Kind kid */
function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef"] }, secret: "geheim", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { admin: mk("chef", "Chef Admin", true), t: mk("t", "Lena Lehrer", true), t2: mk("t2", "Tom Zweit", true), kid: mk("kid", "Anna Eins", false) };
  const cookie = { admin: sessionFor(db, ids.admin), t: sessionFor(db, ids.t), t2: sessionFor(db, ids.t2), kid: sessionFor(db, ids.kid) };
  type Who = keyof typeof cookie | null;
  const req = (who: Who, method: string, path: string, body?: unknown) =>
    app.request(path, {
      method,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const upload = (who: Who, bytes: Buffer, name = "datei.bin") => req(who, "POST", ATTACHMENT_UPLOAD_PATH, { name, data: bytes.toString("base64") });
  const suggest = (who: Who, attachmentIds?: unknown) =>
    req(who, "POST", "/api/reports/suggestions", { competence: "Die Kinder lesen Werte aus einem Diagramm ab.", context: { topic: { newTopic: "Diagramme" } }, ...(attachmentIds !== undefined ? { attachmentIds } : {}) });
  return { db, app, ids, req, upload, suggest };
}

test("Dateiart nur nach Inhalt: PDF, PNG, JPEG, WebP, GIF, HEIC ja; HTML und Kurzes nein", () => {
  assert.equal(sniffAttachment(PDF), "application/pdf");
  assert.equal(sniffAttachment(PNG), "image/png");
  assert.equal(sniffAttachment(JPEG), "image/jpeg");
  assert.equal(sniffAttachment(WEBP), "image/webp");
  assert.equal(sniffAttachment(GIF), "image/gif");
  assert.equal(sniffAttachment(HEIC), "image/heic");
  assert.equal(sniffAttachment(HTML), null);
  assert.equal(sniffAttachment(Buffer.from("%PDF")), null);
  // MP4 hat auch eine ftyp-Box, aber keine HEIF-Marke
  assert.equal(sniffAttachment(Buffer.concat([Buffer.from([0, 0, 0, 20]), Buffer.from("ftypisom"), Buffer.from([0, 0, 2, 0]), Buffer.from("isomavc1"), Buffer.alloc(8)])), null);
});

test("Dateiname: Pfad und Sonderzeichen weg, Endung passend zur erkannten Art", () => {
  assert.equal(cleanFileName("C:\\Users\\x\\Arbeitsblatt 3.pdf", "application/pdf"), "Arbeitsblatt 3.pdf");
  assert.equal(cleanFileName("../../etc/passwd", "image/png"), "passwd.png");
  assert.equal(cleanFileName("tafel.html", "image/jpeg"), "tafel.jpg");
  assert.equal(cleanFileName("\"<b>\".png", "image/png"), "b.png");
  assert.equal(cleanFileName("", "application/pdf"), "Dokument.pdf");
  assert.equal(cleanFileName(".png", "image/png"), "Bild.png");
  assert.ok(cleanFileName("x".repeat(500) + ".gif", "image/gif").length <= 120);
});

test("Lehrkraft lädt hoch, hängt an, Admin sieht und lädt herunter", async () => {
  const w = world();
  const a = await w.upload("t", PDF, "Blatt.pdf");
  assert.equal(a.status, 201);
  const pdf = await a.json() as ReportAttachment;
  assert.deepEqual({ name: pdf.name, mime: pdf.mime, bytes: pdf.bytes }, { name: "Blatt.pdf", mime: "application/pdf", bytes: PDF.length });
  const b = await (await w.upload("t", PNG, "foto.jpg")).json() as ReportAttachment;
  assert.equal(b.mime, "image/png");
  assert.equal(b.name, "foto.png");

  const sent = await w.suggest("t", [pdf.id, b.id]);
  assert.equal(sent.status, 201);
  const { id: reportId } = await sent.json() as { id: string };
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM report_attachments WHERE report_id = ?", reportId)!.n, 2);

  // Liste der Admins: Anhänge am Vorschlag
  const list = await (await w.req("admin", "GET", "/api/reports?kind=suggestion")).json() as { reports: { id: string; attachments?: ReportAttachment[] }[] };
  const item = list.reports.find((r) => r.id === reportId)!;
  assert.deepEqual(item.attachments?.map((f) => f.name), ["Blatt.pdf", "foto.png"]);

  // Ansehen und Herunterladen
  const view = await w.req("admin", "GET", `/api/reports/attachments/${pdf.id}`);
  assert.equal(view.status, 200);
  assert.equal(view.headers.get("content-type"), "application/pdf");
  // PDF immer als Download (Sicherheitsabnahme 6a, Punkt 1), mit abgeschotteter CSP; auch ohne ?download=1
  assert.match(view.headers.get("content-disposition")!, /^attachment; filename="Blatt\.pdf"/);
  assert.equal(view.headers.get("x-content-type-options"), "nosniff");
  assert.match(view.headers.get("content-security-policy")!, /default-src 'none'.*sandbox/);
  assert.deepEqual(Buffer.from(await view.arrayBuffer()), PDF);
  const image = await w.req("admin", "GET", `/api/reports/attachments/${b.id}?download=1`);
  assert.match(image.headers.get("content-disposition")!, /^attachment;/);
  assert.match(image.headers.get("content-security-policy")!, /sandbox/);

  // die Lehrkraft selbst darf ihre Datei sehen, andere nicht (404, nicht 403)
  assert.equal((await w.req("t", "GET", `/api/reports/attachments/${pdf.id}`)).status, 200);
  assert.equal((await w.req("t2", "GET", `/api/reports/attachments/${pdf.id}`)).status, 404);
  assert.equal((await w.req("kid", "GET", `/api/reports/attachments/${pdf.id}`)).status, 404);
  assert.equal((await w.req(null, "GET", `/api/reports/attachments/${pdf.id}`)).status, 401);

  // abgeschickte Anhänge lassen sich nicht mehr einzeln löschen; mit dem Vorschlag gehen sie mit
  assert.equal((await w.req("t", "DELETE", `${ATTACHMENT_UPLOAD_PATH}/${pdf.id}`)).status, 404);
  assert.equal((await w.req("admin", "DELETE", `/api/reports/${reportId}`)).status, 200);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM report_attachments")!.n, 0);
});

test("Rechte: nur Lehrkräfte laden hoch", async () => {
  const w = world();
  assert.equal((await w.upload(null, PNG)).status, 401);
  assert.equal((await w.upload("kid", PNG)).status, 403);
  assert.equal((await w.upload("t", PNG)).status, 201);
});

test("Dateiart und Größe: falscher Inhalt 415, zu groß 413, leer 400", async () => {
  const w = world();
  // Endung und Name sagen PDF, der Inhalt ist HTML
  const html = await w.upload("t", HTML, "brief.pdf");
  assert.equal(html.status, 415);
  assert.match((await html.json() as { error: string }).error, /PDF/);
  assert.equal((await w.upload("t", Buffer.alloc(0))).status, 400);
  assert.equal((await w.req("t", "POST", ATTACHMENT_UPLOAD_PATH, { name: "x.png" })).status, 400);
  assert.equal((await w.req("t", "POST", ATTACHMENT_UPLOAD_PATH, { name: "x.png", data: "kein base64!" })).status, 400);
  // genau an der Grenze ok, ein Byte mehr nicht
  const atLimit = Buffer.concat([PDF, Buffer.alloc(MAX_ATTACHMENT_BYTES - PDF.length, 0x20)]);
  assert.equal((await w.upload("t", atLimit, "gross.pdf")).status, 201);
  const over = await w.upload("t", Buffer.concat([atLimit, Buffer.from(" ")]), "zu-gross.pdf");
  assert.equal(over.status, 413);
  // deutlich zu groß: schon die Anfragegrenze greift
  const huge = await w.upload("t", Buffer.concat([PDF, Buffer.alloc(MAX_ATTACHMENT_BYTES * 2, 0x20)]), "riesig.pdf");
  assert.equal(huge.status, 413);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM report_attachments")!.n, 1);
});

test("Anzahl: höchstens 5 je Vorschlag, höchstens 10 offene je Person", async () => {
  const w = world();
  const ids: string[] = [];
  for (let i = 0; i < MAX_OPEN_ATTACHMENTS; i++) ids.push((await (await w.upload("t", GIF, `bild${i}.gif`)).json() as ReportAttachment).id);
  assert.equal((await w.upload("t", GIF)).status, 429);
  const tooMany = await w.suggest("t", ids.slice(0, MAX_ATTACHMENTS_PER_SUGGESTION + 1));
  assert.equal(tooMany.status, 400);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM reports WHERE kind = 'suggestion'")!.n, 0);
  assert.equal((await w.suggest("t", ids.slice(0, MAX_ATTACHMENTS_PER_SUGGESTION))).status, 201);
  // jetzt sind wieder Plätze frei
  assert.equal((await w.upload("t", GIF)).status, 201);
});

test("Fremde, unbekannte oder schon abgeschickte IDs werden abgelehnt, ohne etwas zu speichern", async () => {
  const w = world();
  const fremd = (await (await w.upload("t2", JPEG)).json() as ReportAttachment).id;
  assert.equal((await w.suggest("t", [fremd])).status, 400);
  assert.equal((await w.suggest("t", ["gibtsnicht"])).status, 400);
  assert.equal((await w.suggest("t", "kein-array")).status, 400);
  assert.equal((await w.suggest("t", [42])).status, 400);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM reports WHERE kind = 'suggestion'")!.n, 0);
  // fremde Datei bleibt offen bei t2
  assert.equal(get<{ report_id: string | null }>(w.db, "SELECT report_id FROM report_attachments WHERE id = ?", fremd)!.report_id, null);
  const own = (await (await w.upload("t", WEBP)).json() as ReportAttachment).id;
  assert.equal((await w.suggest("t", [own])).status, 201);
  assert.equal((await w.suggest("t", [own])).status, 400);
  // ohne Anhänge geht es wie bisher
  assert.equal((await w.suggest("t")).status, 201);
});

test("Offene Dateien: eigene löschen, fremde nicht; nach einem Tag räumt der Server auf", async () => {
  const w = world();
  const mine = (await (await w.upload("t", HEIC, "IMG_0001.HEIC")).json() as ReportAttachment);
  assert.equal(mine.name, "IMG_0001.heic");
  assert.equal((await w.req("t2", "DELETE", `${ATTACHMENT_UPLOAD_PATH}/${mine.id}`)).status, 404);
  // HEIC wird immer heruntergeladen (Browser zeigen es meist nicht an)
  assert.match((await w.req("t", "GET", `/api/reports/attachments/${mine.id}`)).headers.get("content-disposition")!, /^attachment;/);
  assert.equal((await w.req("t", "DELETE", `${ATTACHMENT_UPLOAD_PATH}/${mine.id}`)).status, 200);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM report_attachments")!.n, 0);

  const old = (await (await w.upload("t", PNG)).json() as ReportAttachment).id;
  const sent = (await (await w.upload("t", PNG)).json() as ReportAttachment).id;
  assert.equal((await w.suggest("t", [sent])).status, 201);
  run(w.db, "UPDATE report_attachments SET created_at = ?", new Date(Date.now() - (OPEN_KEEP_HOURS + 1) * 3600_000).toISOString());
  assert.equal(purgeOpenAttachments(w.db), 1);
  assert.equal(get(w.db, "SELECT 1 FROM report_attachments WHERE id = ?", old), undefined);
  assert.ok(get(w.db, "SELECT 1 FROM report_attachments WHERE id = ?", sent));
});

test("MCP (rueckmeldung_anhang): Bilder als Bild, PDF und HEIC als Datei, offene und unbekannte nicht", async () => {
  const w = world();
  const ids: Record<string, string> = {};
  for (const [key, bytes] of Object.entries({ png: PNG, pdf: PDF, heic: HEIC })) ids[key] = ((await (await w.upload("t", bytes)).json()) as ReportAttachment).id;
  const open = ((await (await w.upload("t", JPEG)).json()) as ReportAttachment).id;
  const { id: reportId } = await (await w.suggest("t", [ids.png, ids.pdf, ids.heic])).json() as { id: string };

  const png = attachmentForMcp(w.db, ids.png);
  assert.equal(png.reportId, reportId);
  assert.deepEqual(png.content, { type: "image", mimeType: "image/png", data: PNG.toString("base64") });
  const pdf = attachmentForMcp(w.db, ids.pdf);
  assert.equal(pdf.content.type, "resource");
  assert.deepEqual(pdf.content.type === "resource" && pdf.content.resource, { uri: `anhang:${ids.pdf}`, mimeType: "application/pdf", blob: PDF.toString("base64") });
  assert.equal(attachmentForMcp(w.db, ids.heic).content.type, "resource");

  // noch nicht abgeschickte Dateien gehören zu keinem Vorschlag und sind für Admins nicht abrufbar
  assert.throws(() => attachmentForMcp(w.db, open), (e: { status?: number }) => e.status === 404);
  assert.throws(() => attachmentForMcp(w.db, "gibt-es-nicht"), (e: { status?: number }) => e.status === 404);
});
