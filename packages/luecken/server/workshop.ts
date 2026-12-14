// Aufgaben-Werkstatt (src/content/workshop/FORMAT.md): Übungen als JSON-Vorlagen in der Datenbank. Dieses Modul ist der Kern:
// Dienstfunktionen (auch für die MCP-Werkzeuge) und die Routen unter /api/workshop. Rollen (server/rights.ts):
// Autor:in (author) = eigene Entwürfe, Moderator:in (moderator) = sieht alle und gibt frei, Themen-Moderator:in (topics) =
// Abschnitte anlegen und Übungen verschieben, Admin = alles. Eingebaute Übungen übernehmen/ersetzen darf nur der Admin.
// Freigegebene Übungen werden sofort im Inhalts-Modul (src/content) und im Katalog des Servers registriert; der Browser
// holt sie über GET /api/workshop/published.

import crypto from "node:crypto";
import { Hono, type Context } from "hono";
import type {
  WorkshopBlockDetail, WorkshopBlockSummary, WorkshopComment, WorkshopPublished, WorkshopPublishedBundle, WorkshopSection, WorkshopStatus,
  WorkshopBlockReport, WorkshopConflict, ReportContext, ReportVerdict, WorkshopTestReport, WorkshopUsage, WorkshopVersionInfo,
} from "@app/src/shared/api-types.ts";
import type { AppEnv } from "@app/server/api.ts";
import { buildCatalog, type BlockCatalog, type CatalogBlock } from "@app/server/blocks.ts";
import type { Level } from "@app/src/content/types.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { applyDrafts, readPublished } from "@schule/kern/server/entwurf.ts";
import { hasRight } from "@schule/kern/server/rights.ts";
import { runTemplateTest, type TestPriority } from "./workshop-test-runner.ts";
import { rateLimit } from "./workshop-safety.ts";
import { makeNameFilter } from "./workshop-namefilter.ts";
import { workshopUsageRunning } from "./workshop-usage.ts";
import { collectGaps, inputText, taskText } from "@app/server/mcp/tasktext.ts";
import { checkStep } from "@app/src/content/check.ts";
export { makeNameFilter };
import { isAdmin } from "@schule/kern/server/sessions.ts";
import { allTextFixes } from "./textfix.ts";

export interface WorkshopDeps {
  db: Db;
  config: Config;
  /** wird beim Freigeben/Zurückziehen IN PLACE neu befüllt (überall per Referenz herumgereicht) */
  catalog: BlockCatalog;
}

/** größte erlaubte Vorlage (JSON-Text) */
export const MAX_TEMPLATE_BYTES = 200 * 1024;
/** Mengen je Person: Speichern 30/min, Anlegen 20/Stunde, Kommentare 20/min; je Übung höchstens so viele Versionen; Gesamtgröße aller Vorlagen */
export const SAVES_PER_MINUTE = 30;
export const CREATES_PER_HOUR = 20;
export const COMMENTS_PER_MINUTE = 20;
export const MAX_VERSIONS_PER_BLOCK = 50;
export const MAX_TEMPLATE_BYTES_PER_USER = 50 * 1024 * 1024;

// Inhalts-Module erst bei Bedarf laden (wie server/blocks.ts), damit Module ohne Werkstatt nicht von den Generatoren abhängen
const loadContent = () => import("@app/src/content/index.ts");
const loadTemplateModule = () => import("../src/content/workshop/template.ts");
const loadValidateModule = () => import("@app/src/content/workshop/validate.ts");
const loadNotationModule = () => import("../src/content/workshop/notation.ts");

// ---------------------------------------------------------------------------
// Zeilen und Rechte

interface BlockRow {
  id: string;
  owner_id: string | null;
  title: string;
  section_id: string | null;
  replaces: number;
  status: WorkshopStatus;
  published_version: number | null;
  published_at: string | null;
  published_by: string | null;
  /** zuletzt eingereichte Version (null = nichts eingereicht); die Freigabe nimmt genau diese */
  submitted_version: number | null;
  /** veraltet: „gelesen“ gilt je Person (Tabelle workshop_report_seen); die Spalte wird nur noch migriert */
  reports_seen_at: string | null;
  created_at: string;
  updated_at: string;
}
interface VersionRow { block_id: string; version: number; template: string; author_id: string | null; note: string | null; test_ok: number | null; created_at: string }
interface SectionRow { id: string; chapter_id: string; after_id: string | null; title: string; created_by: string | null; created_at: string }

const isMod = (d: WorkshopDeps, user: UserRow) => hasRight(d.db, d.config, user, "moderator");
const isTopics = (d: WorkshopDeps, user: UserRow) => hasRight(d.db, d.config, user, "topics");
const isAdminUser = (d: WorkshopDeps, user: UserRow) => isAdmin(user, d.config);
/** Darf die Person Übungen schreiben? (Autor:in oder Moderation; Admins haben alle Rechte) */
export const canAuthor = (db: Db, config: Config, user: UserRow | null | undefined): boolean =>
  hasRight(db, config, user, "author") || hasRight(db, config, user, "moderator");

/** Angemeldet und Autor:in/Moderation (Bilder und KI-Chat der Werkstatt) – sonst 401/403 */
export function requireAuthor(db: Db, config: Config, user: UserRow | null | undefined): UserRow {
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (!canAuthor(db, config, user)) throw new HttpError(403, "Das dürfen nur Aufgaben-Autor:innen und -Moderator:innen.");
  return user;
}

/** Hat die Person irgendein Werkstatt-Recht? */
export const hasWorkshopRight = (d: WorkshopDeps, user: UserRow | null | undefined): user is UserRow =>
  Boolean(user) && (hasRight(d.db, d.config, user, "author") || hasRight(d.db, d.config, user, "moderator") || hasRight(d.db, d.config, user, "topics"));

function requireWorkshop(d: WorkshopDeps, user: UserRow | null | undefined): UserRow {
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (!hasWorkshopRight(d, user)) throw new HttpError(403, "Die Aufgaben-Werkstatt ist nur für Lehrkräfte mit der Rolle Aufgaben-Autor:in, Aufgaben-Moderation oder Themen-Moderation (und Admins).");
  return user;
}

function loadBlock(d: WorkshopDeps, user: UserRow, id: string): BlockRow {
  const row = get<BlockRow>(d.db, "SELECT * FROM workshop_blocks WHERE id = ?", id);
  if (!row) throw new HttpError(404, "Diese Werkstatt-Übung gibt es nicht.");
  if (!canSee(d, user, row)) {
    // Themen-Moderation sieht Entwürfe in ihren Abschnitten in der Liste (nur Titel und Stand), aber nicht den Inhalt
    if (isTopics(d, user) && inWorkshopSection(d, row)) throw new HttpError(403, "Dieser Entwurf ist nur für die Autor:in und die Aufgaben-Moderation sichtbar.");
    // Fremde Entwürfe gibt es für Autor:innen nicht (404 statt 403)
    throw new HttpError(404, "Diese Werkstatt-Übung gibt es nicht.");
  }
  return row;
}
const inWorkshopSection = (d: WorkshopDeps, row: Pick<BlockRow, "section_id">) =>
  row.section_id !== null && Boolean(get(d.db, "SELECT 1 FROM workshop_sections WHERE id = ?", row.section_id));
// Entwürfe: Autor:in und Moderation; freigegebene Übungen zusätzlich die Themen-Moderation (zum Verschieben)
const canSee = (d: WorkshopDeps, user: UserRow, row: BlockRow) =>
  isMod(d, user) || (row.owner_id === user.id && canAuthor(d.db, d.config, user)) || (row.published_version !== null && isTopics(d, user));

const latestVersion = (d: WorkshopDeps, id: string) => get<{ v: number | null }>(d.db, "SELECT MAX(version) AS v FROM workshop_versions WHERE block_id = ?", id)?.v ?? 0;
const versionRow = (d: WorkshopDeps, id: string, version: number) => get<VersionRow>(d.db, "SELECT * FROM workshop_versions WHERE block_id = ? AND version = ?", id, version);

function canOf(d: WorkshopDeps, user: UserRow, row: BlockRow, latest: number): WorkshopBlockDetail["can"] {
  const owner = row.owner_id === user.id;
  const mod = isMod(d, user);
  // Ersatz einer eingebauten Übung: bearbeiten und freigeben nur Admins (auch die Moderation nicht)
  const replacement = Boolean(row.replaces);
  const admin = isAdminUser(d, user);
  const edit = replacement ? admin : (owner && canAuthor(d.db, d.config, user)) || mod;
  const neverLive = row.published_at === null;
  return {
    edit,
    submit: edit && (row.status === "draft" || row.status === "archived" || ((row.status === "published") && latest > (row.published_version ?? 0))),
    publish: replacement ? admin : mod,
    // fremde, nie eingereichte Entwürfe löscht nur die Autor:in (oder ein Admin) – die Moderation erst nach dem Einreichen
    delete: edit && neverLive && (row.status === "draft" || row.status === "submitted") && (owner || admin || row.status === "submitted"),
    move: (isTopics(d, user) || isAdminUser(d, user)) && !row.replaces,
  };
}

// ---------------------------------------------------------------------------
// Listen und Einzelansicht

const SUMMARY_SQL = `
  SELECT b.*, u.name AS owner_name,
    (SELECT MAX(v.version) FROM workshop_versions v WHERE v.block_id = b.id) AS version,
    (SELECT v.test_ok FROM workshop_versions v WHERE v.block_id = b.id ORDER BY v.version DESC LIMIT 1) AS test_ok,
    (SELECT COUNT(*) FROM workshop_comments c WHERE c.block_id = b.id) AS comment_count,
    (SELECT COUNT(*) FROM reports rp WHERE rp.block_id = b.id AND rp.kind = 'report' AND rp.created_at > COALESCE((SELECT s.seen_at FROM workshop_report_seen s WHERE s.block_id = b.id AND s.user_id = ?), '')) AS new_reports
  FROM workshop_blocks b LEFT JOIN users u ON u.id = b.owner_id`;
type SummaryRow = BlockRow & { owner_name: string | null; version: number | null; test_ok: number | null; comment_count: number; new_reports: number };

/** Meldungen sehen nur die Autor:in und die Moderation – nur für sie zählt `newReports` */
const mayReadReports = (d: WorkshopDeps, user: UserRow, row: Pick<BlockRow, "owner_id">) => (row.owner_id === user.id && canAuthor(d.db, d.config, user)) || isMod(d, user);

const toSummary = (d: WorkshopDeps, user: UserRow, r: SummaryRow): WorkshopBlockSummary => ({
  id: r.id, title: r.title, ownerId: r.owner_id, ownerName: r.owner_name, status: r.status, sectionId: r.section_id, replaces: Boolean(r.replaces),
  version: r.version ?? 0, publishedVersion: r.published_version, testOk: r.test_ok === null ? null : Boolean(r.test_ok), updatedAt: r.updated_at, commentCount: r.comment_count,
  newReports: mayReadReports(d, user, r) ? r.new_reports : 0,
});

const STATUSES: readonly WorkshopStatus[] = ["draft", "submitted", "published", "archived"];

export function listBlocks(d: WorkshopDeps, user: UserRow | null, status?: string | null): WorkshopBlockSummary[] {
  const u = requireWorkshop(d, user);
  if (status && !STATUSES.includes(status as WorkshopStatus)) throw new HttpError(400, `Dieser Stand ist unbekannt (möglich: ${STATUSES.join(", ")}).`);
  const where: string[] = [];
  const params: string[] = [u.id]; // erster Platzhalter: „gelesen“ je Person (SUMMARY_SQL)
  if (!isMod(d, u)) {
    // Autor:innen: eigene. Themen-Moderation zusätzlich: freigegebene und alle Übungen in Abschnitten der Werkstatt
    // (fremde Entwürfe nur als Titel und Stand – den Inhalt sehen nur Autor:in und Moderation)
    if (isTopics(d, u)) { where.push("(b.owner_id = ? OR b.published_version IS NOT NULL OR b.section_id IN (SELECT id FROM workshop_sections))"); params.push(u.id); }
    else { where.push("b.owner_id = ?"); params.push(u.id); }
  }
  if (status) { where.push("b.status = ?"); params.push(status); }
  return all<SummaryRow>(d.db, `${SUMMARY_SQL} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY b.updated_at DESC`, ...params).map((r) => toSummary(d, u, r));
}

export function getBlock(d: WorkshopDeps, user: UserRow | null, id: string, version?: number): WorkshopBlockDetail {
  const u = requireWorkshop(d, user);
  const row = loadBlock(d, u, id);
  const summary = toSummary(d, u, get<SummaryRow>(d.db, `${SUMMARY_SQL} WHERE b.id = ?`, u.id, id)!);
  const shown = version ?? summary.version;
  const v = versionRow(d, id, shown);
  if (!v) throw new HttpError(404, "Diese Version gibt es nicht.");
  const versions = all<VersionRow & { author_name: string | null }>(d.db, "SELECT v.*, u.name AS author_name FROM workshop_versions v LEFT JOIN users u ON u.id = v.author_id WHERE v.block_id = ? ORDER BY v.version DESC", id).map((r): WorkshopVersionInfo => ({
    version: r.version, authorName: r.author_name, note: r.note, testOk: r.test_ok === null ? null : Boolean(r.test_ok), createdAt: r.created_at,
  }));
  const comments = all<{ id: string; author_name: string | null; text: string; created_at: string }>(d.db, "SELECT c.id, u.name AS author_name, c.text, c.created_at FROM workshop_comments c LEFT JOIN users u ON u.id = c.author_id WHERE c.block_id = ? ORDER BY c.created_at, c.rowid", id)
    .map((r): WorkshopComment => ({ id: r.id, authorName: r.author_name, text: r.text, createdAt: r.created_at }));
  const can = canOf(d, u, row, summary.version);
  return {
    ...summary, template: JSON.parse(v.template), shownVersion: shown, versions, comments, can,
    submittedVersion: row.status === "submitted" ? row.submitted_version : null,
    usage: can.publish && row.published_version !== null ? workshopUsage(d.db, id, u.id) : null,
  };
}

/** Wo steckt die Übung im Schulalltag? (Hausaufgaben, Freigaben, Aufgabenserien, Pläne) – wichtig vor dem Zurückziehen */
export const workshopUsage = (db: Db, id: string, viewerId?: string): WorkshopUsage => workshopUsageRunning(db, id, undefined, viewerId);

// ---------------------------------------------------------------------------
// Abschnitte im Katalog

interface SectionPlace { id: string; chapterId: string }
async function findSection(id: string | null | undefined): Promise<SectionPlace | null> {
  if (!id) return null;
  const c = await loadContent();
  for (const book of c.books) for (const chapter of book.chapters) if (chapter.sections.some((s) => s.id === id)) return { id, chapterId: chapter.id };
  return null;
}

async function requireSection(id: unknown): Promise<string> {
  if (typeof id !== "string" || !(await findSection(id))) throw new HttpError(400, "Diesen Abschnitt gibt es nicht (sectionId aus dem Katalog, z. B. aus werkstatt_abschnitte).");
  return id;
}

/**
 * Katalog des Servers in place aus den Büchern neu bauen (alle halten dieselbe Map-Referenz). Mit `db` kommen
 * zurückgezogene Werkstatt-Übungen als Einträge ohne Generator (ready = false, withdrawn) dazu: Titel und frühere
 * Ergebnisse bleiben sichtbar (Lehrkraft sieht den Titel statt der ID), üben und zuweisen geht nicht mehr.
 */
export async function refreshCatalog(catalog: BlockCatalog, db?: Db) {
  const c = await loadContent();
  const fresh = buildCatalog(c.books, c.getBlockDef, c.isWorkshopManaged, c.isWorkshopSection) as Map<string, CatalogBlock>;
  if (db) addWithdrawn(db, c, fresh);
  // Entwürfe (Kapitel/Übungen mit `entwurf` im Code, noch nicht veröffentlicht) bleiben gesperrt; ohne db sind alle zu
  applyDrafts(fresh, c.books, db ? readPublished(db) : undefined);
  const target = catalog as Map<string, ReturnType<typeof buildCatalog> extends ReadonlyMap<string, infer V> ? V : never>;
  target.clear();
  for (const [key, value] of fresh) target.set(key, value);
}

function addWithdrawn(db: Db, c: Awaited<ReturnType<typeof loadContent>>, catalog: Map<string, CatalogBlock>) {
  const rows = all<{ id: string; title: string; section_id: string | null }>(db, "SELECT id, title, section_id FROM workshop_blocks WHERE status = 'archived' AND published_version IS NULL AND replaces = 0");
  let extra = 0;
  for (const row of rows) {
    if (catalog.has(row.id) || !row.section_id) continue;
    let place: { book: (typeof c.books)[number]; chapter: (typeof c.books)[number]["chapters"][number]; section: (typeof c.books)[number]["chapters"][number]["sections"][number] } | null = null;
    for (const book of c.books) for (const chapter of book.chapters) for (const section of chapter.sections) if (section.id === row.section_id) place = { book, chapter, section };
    if (!place) continue;
    const newest = get<{ template: string }>(db, "SELECT template FROM workshop_versions WHERE block_id = ? ORDER BY version DESC LIMIT 1", row.id);
    let levels: Level[] = [1, 2, 3];
    try {
      const keys = Object.keys((JSON.parse(newest?.template ?? "{}") as { levels?: Record<string, unknown> }).levels ?? {}).map(Number).filter((n): n is Level => n === 1 || n === 2 || n === 3);
      if (keys.length) levels = keys.sort();
    } catch { /* kaputte Vorlage: alle drei Stufen */ }
    const sameSection = place.section.blocks.map((b) => catalog.get(b.id)?.order).filter((n): n is number => typeof n === "number");
    catalog.set(row.id, {
      id: row.id, title: `${row.title} (zurückgezogen)`, levels, ready: false, chapter: place.chapter.number, section: place.section.number,
      grade: place.book.grade ?? 5, order: sameSection.length ? Math.max(...sameSection) + 0.5 : catalog.size + extra++,
      chapterTitle: place.chapter.title ?? "", sectionTitle: place.section.title ?? "", workshop: true, withdrawn: true, ...(c.isWorkshopSection(place.section.id) ? { sectionWorkshop: true } : {}),
    });
  }
}

const sectionDto = (r: SectionRow): WorkshopSection => ({ id: r.id, chapterId: r.chapter_id, afterId: r.after_id, title: r.title });
const allSections = (d: WorkshopDeps) => all<SectionRow>(d.db, "SELECT * FROM workshop_sections ORDER BY created_at, rowid");

export function listSections(d: WorkshopDeps, user: UserRow | null): WorkshopSection[] {
  requireWorkshop(d, user);
  return allSections(d).map(sectionDto);
}

const cleanTitle = (value: unknown, what: string, max = 120): string => {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (!text) throw new HttpError(400, `${what} fehlt.`);
  if (text.length > max) throw new HttpError(400, `${what} ist zu lang (höchstens ${max} Zeichen).`);
  return text;
};

export async function createSection(d: WorkshopDeps, user: UserRow | null, input: { chapterId?: unknown; afterId?: unknown; title?: unknown }): Promise<WorkshopSection> {
  const u = requireWorkshop(d, user);
  if (!isTopics(d, u)) throw new HttpError(403, "Abschnitte anlegen darf nur die Themen-Moderation (oder ein Admin).");
  const title = cleanTitle(input.title, "Der Titel des Abschnitts");
  const c = await loadContent();
  const chapterId = typeof input.chapterId === "string" ? input.chapterId : "";
  const chapter = c.books.flatMap((b) => b.chapters).find((ch) => ch.id === chapterId);
  if (!chapter) throw new HttpError(400, "Dieses Kapitel gibt es nicht (chapterId aus dem Katalog).");
  const afterId = typeof input.afterId === "string" && input.afterId ? input.afterId : null;
  if (afterId && !chapter.sections.some((s) => s.id === afterId)) throw new HttpError(400, "Der Abschnitt, hinter den der neue kommen soll, steht nicht in diesem Kapitel.");
  const id = "ws-" + crypto.randomBytes(4).toString("hex");
  const placement = { id, chapterId, afterId, title };
  // erst in die Datenbank (mit Rückgängig bei Fehler), dann im Inhalt einhängen – kein halber Zustand
  transaction(d.db, () => {
    run(d.db, "INSERT INTO workshop_sections (id, chapter_id, after_id, title, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)", id, chapterId, afterId, title, u.id, nowIso());
    const error = c.registerWorkshopSection(placement);
    if (error) throw new HttpError(409, error);
  });
  invalidatePublished(d.db);
  await refreshCatalog(d.catalog, d.db);
  return placement;
}

export async function renameSection(d: WorkshopDeps, user: UserRow | null, id: string, title: unknown): Promise<WorkshopSection> {
  const u = requireWorkshop(d, user);
  if (!isTopics(d, u)) throw new HttpError(403, "Abschnitte ändern darf nur die Themen-Moderation (oder ein Admin).");
  const row = get<SectionRow>(d.db, "SELECT * FROM workshop_sections WHERE id = ?", id);
  if (!row) throw new HttpError(404, "Diesen Abschnitt gibt es nicht.");
  const clean = cleanTitle(title, "Der Titel des Abschnitts");
  run(d.db, "UPDATE workshop_sections SET title = ? WHERE id = ?", clean, id);
  const c = await loadContent();
  c.registerWorkshopSection({ id, chapterId: row.chapter_id, afterId: row.after_id, title: clean });
  invalidatePublished(d.db);
  await refreshCatalog(d.catalog, d.db);
  return sectionDto({ ...row, title: clean });
}

export async function deleteSection(d: WorkshopDeps, user: UserRow | null, id: string): Promise<void> {
  const u = requireWorkshop(d, user);
  if (!isTopics(d, u)) throw new HttpError(403, "Abschnitte löschen darf nur die Themen-Moderation (oder ein Admin).");
  const row = get<SectionRow>(d.db, "SELECT * FROM workshop_sections WHERE id = ?", id);
  if (!row) throw new HttpError(404, "Diesen Abschnitt gibt es nicht.");
  const inside = all<{ id: string; title: string; status: WorkshopStatus }>(d.db, "SELECT id, title, status FROM workshop_blocks WHERE section_id = ? ORDER BY updated_at DESC", id);
  if (inside.length) {
    const STATUS_TEXT: Record<WorkshopStatus, string> = { draft: "Entwurf", submitted: "eingereicht", published: "freigegeben", archived: "zurückgezogen" };
    const shown = inside.slice(0, 8).map((b) => `„${b.title}“ (${STATUS_TEXT[b.status]})`).join(", ");
    throw new HttpError(409, `In diesem Abschnitt liegen noch ${inside.length} Werkstatt-Übung(en): ${shown}${inside.length > 8 ? ", …" : ""}. Bitte erst in einen anderen Abschnitt verschieben.`);
  }
  transaction(d.db, () => {
    // Abschnitte, die hinter diesem eingehängt wurden, rücken auf
    run(d.db, "UPDATE workshop_sections SET after_id = ? WHERE after_id = ?", row.after_id, id);
    run(d.db, "DELETE FROM workshop_sections WHERE id = ?", id);
  });
  const c = await loadContent();
  c.unregisterWorkshopSection(id);
  invalidatePublished(d.db);
  await refreshCatalog(d.catalog, d.db);
}

// ---------------------------------------------------------------------------
// Übungen anlegen, Versionen speichern

/** tiefste erlaubte Verschachtelung einer Vorlage (sehr tiefes JSON bringt JSON.stringify und die Prüfung zum Absturz) */
export const MAX_TEMPLATE_DEPTH = 60;

/** Ist das JSON tiefer verschachtelt als erlaubt? (iterativ – selbst ohne Rekursion, damit es nie überläuft) */
export function tooDeep(value: unknown, limit = MAX_TEMPLATE_DEPTH): boolean {
  const stack: [unknown, number][] = [[value, 1]];
  while (stack.length) {
    const [item, depth] = stack.pop()!;
    if (item === null || typeof item !== "object") continue;
    if (depth > limit) return true;
    for (const child of Object.values(item)) stack.push([child, depth + 1]);
  }
  return false;
}
const requireShallow = (raw: unknown) => {
  if (tooDeep(raw)) throw new HttpError(400, `Die Vorlage ist zu tief verschachtelt (höchstens ${MAX_TEMPLATE_DEPTH} Ebenen).`);
};

function parseTemplate(raw: unknown, shapeErrors: (raw: unknown) => string[]): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new HttpError(400, "Die Vorlage (template) muss ein JSON-Objekt sein.");
  requireShallow(raw);
  const text = JSON.stringify(raw);
  if (Buffer.byteLength(text) > MAX_TEMPLATE_BYTES) throw new HttpError(413, `Die Vorlage ist zu groß (höchstens ${MAX_TEMPLATE_BYTES / 1024} KB).`);
  const errors = shapeErrors(raw);
  if (errors.length) throw new HttpError(400, "Die Vorlage hat Formfehler: " + errors.join(" "));
  return raw as Record<string, unknown>;
}

/** Leeres Gerüst: eine Stufe, keine Variablen, ein Schritt ohne Arbeitsauftrag, Feld, Tipp und Lösung (der Prüflauf meldet „Schritt ohne Feld“) */
const SKELETON = (title: string) => ({
  format: 1,
  title,
  description: "",
  vars: {},
  levels: { "1": { label: "" } },
  task: { steps: [{ instruction: "", content: [], hint: "", explanation: "" }] },
});

const newBlockId = () => "w-" + crypto.randomBytes(4).toString("hex");

/** Vorlage aus einer eingebauten Übung: die JSON-Vorlage, wenn sie umgestellt ist – sonst je Stufe eine Beispielaufgabe in festen Werten */
async function templateFromBuiltin(blockId: string): Promise<{ template: Record<string, unknown>; sectionId: string }> {
  const c = await loadContent();
  const def = c.getBuiltinBlockDef(blockId);
  const loc = c.locateBlock(blockId);
  if (!def || !loc) throw new HttpError(404, "Diese eingebaute Übung gibt es nicht oder sie hat noch keinen Generator.");
  // schon ins JSON-Format umgestellt: die Vorlage selbst übernehmen (mit Zufallswerten, Tipps, Lösungswegen)
  const own = c.getBuiltinTemplate(blockId);
  if (own) return { template: JSON.parse(JSON.stringify(own)) as Record<string, unknown>, sectionId: loc.section.id };
  const levels: Record<string, unknown> = {};
  for (const level of def.levels) {
    let task = null;
    for (let attempt = 0; attempt < 10 && !task; attempt++) {
      try { task = c.generateTask(def, level, c.createRng(level * 101 + attempt + 1)); } catch { /* nächster Versuch */ }
    }
    if (!task) throw new HttpError(409, `Für Stufe ${level} ließ sich keine Beispielaufgabe erzeugen.`);
    levels[String(level)] = {
      label: loc.block.levels[level] ?? `Stufe ${level}`,
      task: literal(JSON.parse(JSON.stringify({ ...(task.intro ? { intro: task.intro } : {}), steps: task.steps }))),
    };
  }
  // Hilfsmittel der eingebauten Übung je Stufe übernehmen (sonst meldet der Prüflauf „verlangt Taschenrechner“)
  const tools = Object.fromEntries(Object.entries(c.toolsByLevel(blockId, def.levels)).filter(([, tool]) => tool !== "none"));
  return { template: { format: 1, title: loc.block.title, description: loc.block.description ?? "", vars: {}, levels, ...(Object.keys(tools).length ? { tools } : {}) }, sectionId: loc.section.id };
}

/**
 * Feste Texte aus einer eingebauten Aufgabe als Vorlage: „{{“ und „}}“ kommen in TeX vor (\cmd{-}{{x}}, \frac{{x}+3}{6}) und
 * wären sonst Platzhalter – mit Leerzeichen dazwischen setzt TeX dasselbe
 */
function literal(value: unknown): unknown {
  if (typeof value === "string") return value.replace(/\{\{/g, "{ {").replace(/\}\}/g, "} }");
  if (Array.isArray(value)) return value.map(literal);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, literal(v)]));
  return value;
}

/** Bytes aller Vorlagen-Versionen, die die Person gespeichert hat (Ansicht: Summe der Vorlagen-Texte) */
const storedBytes = (d: WorkshopDeps, userId: string) =>
  get<{ n: number | null }>(d.db, "SELECT SUM(LENGTH(CAST(template AS BLOB))) AS n FROM workshop_versions WHERE author_id = ?", userId)?.n ?? 0;

function requireStorage(d: WorkshopDeps, userId: string, incoming: number) {
  const used = storedBytes(d, userId);
  if (used + incoming > MAX_TEMPLATE_BYTES_PER_USER) {
    throw new HttpError(413, `Deine gespeicherten Versionen belegen schon ${(used / 1024 / 1024).toFixed(1).replace(".", ",")} MB (erlaubt sind ${MAX_TEMPLATE_BYTES_PER_USER / 1024 / 1024} MB insgesamt). Bitte lösche Entwürfe, die du nicht mehr brauchst.`);
  }
}

export interface NewWorkshopBlock {
  title?: unknown;
  sectionId?: unknown;
  template?: unknown;
  /** nur Admin: Vorlage aus der eingebauten Übung mit dieser ID */
  fromBuiltin?: unknown;
  /** nur Admin, mit fromBuiltin: dieselbe ID wie die eingebaute (ersetzt beim Freigeben deren Generator) */
  replace?: unknown;
  /** Schreibweise der Formeln im Gerüst einer neuen Übung ("tex" | "typst"; Standard tex) */
  notation?: unknown;
}

export async function createBlock(d: WorkshopDeps, user: UserRow | null, input: NewWorkshopBlock): Promise<WorkshopBlockDetail> {
  const u = requireWorkshop(d, user);
  if (!canAuthor(d.db, d.config, u)) throw new HttpError(403, "Übungen anlegen dürfen Aufgaben-Autor:innen und die Moderation.");
  const tm = await loadTemplateModule();
  const vm = await loadValidateModule();
  const formCheck = (raw: unknown) => [...tm.shapeErrors(raw), ...vm.formErrors(raw)];
  let id = newBlockId();
  let sectionId: string;
  let template: Record<string, unknown>;
  let replaces = 0;
  if (input.fromBuiltin !== undefined && input.fromBuiltin !== null && input.fromBuiltin !== "") {
    if (!isAdminUser(d, u)) throw new HttpError(403, "Eingebaute Übungen als Vorlage übernehmen oder ersetzen darf nur ein Admin.");
    if (typeof input.fromBuiltin !== "string") throw new HttpError(400, "fromBuiltin muss eine Block-ID sein.");
    const built = await templateFromBuiltin(input.fromBuiltin);
    template = built.template;
    sectionId = built.sectionId;
    if (input.replace === true) {
      const before = get<BlockRow>(d.db, "SELECT * FROM workshop_blocks WHERE id = ?", input.fromBuiltin);
      if (before) {
        // Eine zurückgezogene Ersatz-Zeile wird wieder aufgenommen (die ID ist ja schon vergeben), alles andere blockiert
        if (before.replaces && before.status === "archived" && before.published_version === null) {
          transaction(d.db, () => run(d.db, "UPDATE workshop_blocks SET status = 'draft', owner_id = ?, submitted_version = NULL, updated_at = ? WHERE id = ?", u.id, nowIso(), before.id));
          return getBlock(d, u, before.id);
        }
        throw new HttpError(409, "Diese eingebaute Übung wird schon durch eine Werkstatt-Übung ersetzt.");
      }
      id = input.fromBuiltin;
      replaces = 1;
    } else if (input.sectionId !== undefined) sectionId = await requireSection(input.sectionId);
  } else {
    sectionId = await requireSection(input.sectionId);
    if (input.notation !== undefined && input.notation !== null && input.notation !== "tex" && input.notation !== "typst") throw new HttpError(400, "notation muss \"tex\" oder \"typst\" sein.");
    if (input.template === undefined) {
      // Gerüst gleich in der gewünschten Schreibweise anlegen (keine zweite Version nötig)
      const skeleton = SKELETON(typeof input.title === "string" && input.title.trim() ? input.title.trim() : "Neue Übung");
      const nm = await loadNotationModule();
      template = input.notation === "typst" ? nm.convertTemplate(skeleton as never, "typst") as unknown as Record<string, unknown> : skeleton;
    } else template = parseTemplate(input.template, formCheck);
  }
  const title = cleanTitle(input.title ?? template.title, "Der Titel der Übung", 200);
  template = { ...template, title };
  const now = nowIso();
  const text = JSON.stringify(template);
  requireStorage(d, u.id, Buffer.byteLength(text));
  // erst nach erfolgreicher Prüfung der Eingabe zählen: Fehlversuche (falscher Bereich, ungültige Vorlage …) verbrauchen das Stundenlimit nicht
  rateLimit(`ws-create:${u.id}`, CREATES_PER_HOUR, 3_600_000, `Du hast in der letzten Stunde schon ${CREATES_PER_HOUR} Übungen angelegt. Bitte warte etwas oder arbeite in einer vorhandenen Übung weiter.`);
  transaction(d.db, () => {
    run(d.db, "INSERT INTO workshop_blocks (id, owner_id, title, section_id, replaces, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'draft', ?, ?)", id, u.id, title, sectionId, replaces, now, now);
    run(d.db, "INSERT INTO workshop_versions (block_id, version, template, author_id, note, test_ok, created_at) VALUES (?, 1, ?, ?, ?, NULL, ?)", id, text, u.id, replaces ? "Aus der eingebauten Übung übernommen" : null, now);
  });
  return getBlock(d, u, id);
}

export function saveVersion(d: WorkshopDeps, user: UserRow | null, id: string, input: { template?: unknown; note?: unknown; baseVersion?: unknown }): Promise<WorkshopBlockDetail> {
  return Promise.all([loadTemplateModule(), loadValidateModule()]).then(([tm, vm]) => {
    const u = requireWorkshop(d, user);
    const row = loadBlock(d, u, id);
    if (!canOf(d, u, row, latestVersion(d, id)).edit) throw new HttpError(403, row.replaces ? "Ersatz-Übungen für eingebaute Übungen darf nur ein Admin ändern." : "Diese Übung darfst du nicht ändern.");
    rateLimit(`ws-save:${u.id}`, SAVES_PER_MINUTE, 60_000, "Du speicherst gerade sehr oft. Bitte warte eine Minute.");
    const template = parseTemplate(input.template, (raw) => [...tm.shapeErrors(raw), ...vm.formErrors(raw)]);
    const title = cleanTitle(template.title, "Der Titel der Übung", 200);
    const text = JSON.stringify(template);
    requireStorage(d, u.id, Buffer.byteLength(text));
    const note = typeof input.note === "string" && input.note.trim() ? input.note.trim().slice(0, 300) : null;
    const base = input.baseVersion === undefined || input.baseVersion === null ? null : input.baseVersion;
    if (base !== null && (typeof base !== "number" || !Number.isInteger(base) || base < 1)) throw new HttpError(400, "baseVersion muss eine ganze Zahl ab 1 sein.");
    const now = nowIso();
    transaction(d.db, () => {
      const latest = latestVersion(d, id);
      // Gleichzeitiges Bearbeiten (zwei Fenster, zwei Personen): nur auf der neuesten Fassung weiterschreiben
      if (base !== null && base !== latest) {
        const by = get<{ name: string | null; created_at: string }>(d.db, "SELECT u.name, v.created_at FROM workshop_versions v LEFT JOIN users u ON u.id = v.author_id WHERE v.block_id = ? AND v.version = ?", id, latest);
        const conflict: WorkshopConflict = { latestVersion: latest, byName: by?.name ?? null };
        throw new HttpError(409, `Inzwischen gibt es Version ${latest} (gespeichert von ${by?.name ?? "jemand anderem"}). Lade die Übung neu, bevor du weiterschreibst.`, { conflict });
      }
      // Genau dieser Inhalt hat den Test eben bestanden (ungespeicherter Stand): das Ergebnis gilt für die neue Version
      const key = passedKey(u.id, id, input.template);
      const testedAt = passedUnsaved.get(key);
      const alreadyPassed = testedAt !== undefined && Date.now() - testedAt <= PASSED_TTL_MS;
      run(d.db, "INSERT INTO workshop_versions (block_id, version, template, author_id, note, test_ok, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", id, latest + 1, text, u.id, note, alreadyPassed ? 1 : null, now);
      // Eine eingereichte Übung wird mit dem Speichern wieder zum Entwurf (die Moderation soll nicht eine andere Fassung sehen
      // als die, die eingereicht wurde); eine freigegebene bleibt in ihrer Version live.
      const status = row.status === "submitted" ? (row.published_version !== null ? "published" : "draft") : row.status;
      run(d.db, "UPDATE workshop_blocks SET title = ?, status = ?, submitted_version = CASE WHEN status = 'submitted' THEN NULL ELSE submitted_version END, updated_at = ? WHERE id = ?", title, status, now, id);
      pruneVersions(d, id);
    });
    return getBlock(d, u, id);
  });
}

/**
 * Alte Versionen über MAX_VERSIONS_PER_BLOCK löschen – behalten werden die neuesten, die erste, die freigegebene und die eingereichte
 * (Zählung der Versionsnummern geht danach weiter: MAX(version) bleibt die neueste).
 */
function pruneVersions(d: WorkshopDeps, id: string) {
  const row = get<{ published_version: number | null; submitted_version: number | null }>(d.db, "SELECT published_version, submitted_version FROM workshop_blocks WHERE id = ?", id);
  run(d.db,
    `DELETE FROM workshop_versions WHERE block_id = ? AND version != 1 AND version != COALESCE(?, -1) AND version != COALESCE(?, -1)
       AND version NOT IN (SELECT version FROM workshop_versions WHERE block_id = ? ORDER BY version DESC LIMIT ?)`,
    id, row?.published_version ?? null, row?.submitted_version ?? null, id, MAX_VERSIONS_PER_BLOCK);
}

// ---------------------------------------------------------------------------
// Prüflauf

/** Prüflauf im Worker mit Zeitlimit (server/workshop-test-runner.ts); wirft HttpError 422 bei Zeitüberschreitung */
const runTest = (raw: unknown, id: string, userId?: string, priority?: TestPriority, signal?: AbortSignal): Promise<WorkshopTestReport> => runTemplateTest(raw, { id, seeds: 40, userId, priority, signal });

/** Alle Bilder der Vorlage (/api/workshop/images/<id>) müssen in workshop_images vorhanden sein */
function requireImages(d: WorkshopDeps, template: unknown, what: string) {
  const ids = new Set([...JSON.stringify(template).matchAll(/\/api\/workshop\/images\/([A-Za-z0-9_-]+)/g)].map((m) => m[1]));
  const missing = [...ids].filter((imageId) => !get(d.db, "SELECT 1 FROM workshop_images WHERE id = ?", imageId));
  if (missing.length) throw new HttpError(409, `${what}: ${missing.length === 1 ? "Ein Bild der Vorlage existiert" : "Bilder der Vorlage existieren"} nicht (mehr): ${missing.join(", ")}.`);
}

/**
 * Bestandener Test eines ungespeicherten Stands: Wird genau dieser Inhalt (Hash) danach gespeichert, gilt der Test auch für die neue
 * Version (sonst stünde sie nach dem Speichern auf „nicht getestet“). Nur im Speicher, nur für dieselbe Person und Übung, 1 Stunde.
 */
const passedUnsaved = new Map<string, number>();
const PASSED_TTL_MS = 60 * 60_000;
const canon = (value: unknown): string => JSON.stringify(value, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const passedKey = (userId: string, blockId: string, template: unknown) => `${userId}|${blockId}|${crypto.createHash("sha256").update(canon(template)).digest("hex")}`;

/** `signal`: Abbruch der Anfrage – beendet den Prüflauf (Kindprozess) sofort */
export async function testBlock(d: WorkshopDeps, user: UserRow | null, id: string, template?: unknown, signal?: AbortSignal): Promise<WorkshopTestReport> {
  const u = requireWorkshop(d, user);
  const row = loadBlock(d, u, id);
  if (template !== undefined && template !== null) {
    requireShallow(template);
    if (Buffer.byteLength(JSON.stringify(template)) > MAX_TEMPLATE_BYTES) throw new HttpError(413, `Die Vorlage ist zu groß (höchstens ${MAX_TEMPLATE_BYTES / 1024} KB).`);
    const report = await runTest(template, row.id, u.id, undefined, signal);
    const key = passedKey(u.id, row.id, template);
    if (report.ok) {
      const now = Date.now();
      for (const [k, at] of passedUnsaved) if (now - at > PASSED_TTL_MS) passedUnsaved.delete(k);
      if (passedUnsaved.size > 500) passedUnsaved.clear();
      passedUnsaved.set(key, now);
    } else passedUnsaved.delete(key);
    return report;
  }
  return testStored(d, row.id, latestVersion(d, row.id), u.id, undefined, signal);
}

/** Prüflauf einer gespeicherten Version (Ergebnis wird als test_ok gespeichert) */
async function testStored(d: WorkshopDeps, id: string, version: number, userId?: string, priority?: TestPriority, signal?: AbortSignal): Promise<WorkshopTestReport> {
  const v = versionRow(d, id, version);
  if (!v) throw new HttpError(404, "Diese Version gibt es nicht.");
  const report = await runTest(JSON.parse(v.template), id, userId, priority, signal);
  run(d.db, "UPDATE workshop_versions SET test_ok = ? WHERE block_id = ? AND version = ?", report.ok ? 1 : 0, id, version);
  return report;
}

function failMessage(report: WorkshopTestReport, what: string): string {
  const errors = report.issues.filter((i) => i.level === "error");
  return `${what}: Der Prüflauf hat ${errors.length} Fehler. ` + errors.slice(0, 3).map((i) => (i.where ? i.where + ": " : "") + i.message).join(" | ");
}

// ---------------------------------------------------------------------------
// Einreichen, Freigeben, Zurückziehen

/** Ersatz einer eingebauten Übung: die Vorlage muss alle Stufen der eingebauten haben (sonst fehlen Kindern Stufen, die sie geübt haben) */
async function requireAllBuiltinLevels(row: Pick<BlockRow, "id" | "replaces">, template: unknown, what: string) {
  if (!row.replaces) return;
  const c = await loadContent();
  const have = new Set(Object.keys(((template ?? {}) as { levels?: Record<string, unknown> }).levels ?? {}));
  const missing = c.builtinLevelKeys(row.id).filter((level) => !have.has(String(level)));
  if (missing.length) {
    throw new HttpError(409, `${what}: Die eingebaute Übung hat ${missing.length === 1 ? "die Stufe" : "die Stufen"} ${missing.join(", ")}, die in der Vorlage fehl${missing.length === 1 ? "t" : "en"}. Ein Ersatz braucht alle Stufen der eingebauten Übung, sonst kommen Kinder, die diese Stufe schon geübt haben, nicht weiter.`);
  }
}

export async function submitBlock(d: WorkshopDeps, user: UserRow | null, id: string, signal?: AbortSignal): Promise<WorkshopBlockDetail> {
  const u = requireWorkshop(d, user);
  const row = loadBlock(d, u, id);
  const latest = latestVersion(d, id);
  if (!canOf(d, u, row, latest).submit) throw new HttpError(409, row.status === "submitted" ? "Diese Übung ist schon eingereicht." : "Diese Übung kannst du jetzt nicht einreichen.");
  const stored = versionRow(d, id, latest)!;
  // Prüflauf der neuesten Version: gespeichertes Ergebnis, sonst jetzt nachholen
  const report = stored.test_ok === 1 ? null : await testStored(d, id, latest, u.id, undefined, signal);
  if (report && !report.ok) throw new HttpError(409, failMessage(report, "Einreichen nicht möglich"));
  await requireAllBuiltinLevels(row, JSON.parse(stored.template), "Einreichen nicht möglich");
  requireImages(d, stored.template, "Einreichen nicht möglich");
  // gemerkt wird die Version, die geprüft wurde – die Freigabe nimmt genau diese, auch wenn inzwischen weitergeschrieben wird
  // Der Prüflauf war asynchron: inzwischen kann jemand weitergeschrieben oder den Stand geändert haben → nur dann einreichen,
  // wenn die geprüfte Version noch die neueste und der Stand derselbe ist (bedingtes UPDATE), sonst 409
  const changed = run(d.db,
    "UPDATE workshop_blocks SET status = 'submitted', submitted_version = ?, updated_at = ? WHERE id = ? AND status = ? AND (SELECT MAX(version) FROM workshop_versions WHERE block_id = ?) = ?",
    latest, nowIso(), id, row.status, id, latest).changes;
  if (!changed) {
    throw new HttpError(409, "Während der Prüfung wurde die Übung geändert (neue Version gespeichert oder Stand gewechselt). Lade sie neu und reiche die neueste Version ein.", { conflict: { latestVersion: latestVersion(d, id), byName: null } });
  }
  return getBlock(d, u, id);
}

type ContentModule = Awaited<ReturnType<typeof loadContent>>;
type TemplateModule = Awaited<ReturnType<typeof loadTemplateModule>>;

/** Vorlage in das Inhalts-Modul einhängen (Fehlermeldung oder null); der Katalog des Servers folgt mit refreshCatalog */
function goLive(c: ContentModule, tm: TemplateModule, d: WorkshopDeps, row: Pick<BlockRow, "id" | "section_id">, version: number): string | null {
  const v = versionRow(d, row.id, version);
  if (!v) return "Diese Version gibt es nicht.";
  return c.registerWorkshopBlock({ id: row.id, sectionId: row.section_id, template: tm.normalizeTemplate(JSON.parse(v.template)) });
}

/** Den Stand des Inhalts-Moduls wie vor einer fehlgeschlagenen Freigabe/Verschiebung wiederherstellen */
function restoreLive(c: ContentModule, tm: TemplateModule, d: WorkshopDeps, before: BlockRow) {
  try {
    if (before.published_version === null) c.unregisterWorkshopBlock(before.id);
    else goLive(c, tm, d, before, before.published_version);
  } catch (error) { console.warn(`[werkstatt] Stand von ${before.id} ließ sich nicht wiederherstellen: ${(error as Error).message}`); }
}

/** Stufen einer Vorlage (Schlüssel von levels) */
const levelKeys = (template: unknown): string[] => Object.keys(((template ?? {}) as { levels?: Record<string, unknown> }).levels ?? {});

/**
 * Entfernt die neue Version Stufen, die die live geschaltete hat, und wird die Übung genutzt (Hausaufgaben auf dieser Stufe,
 * Freigaben zum Üben, Aufgabenserien, Pläne)? Dann 409 mit der Nutzung – außer die Freigabe wird ausdrücklich bestätigt.
 */
function requireLevelsKept(d: WorkshopDeps, row: BlockRow, newTemplate: unknown, confirm: boolean, confirmName: string) {
  if (row.published_version === null || confirm) return;
  const live = versionRow(d, row.id, row.published_version);
  if (!live) return;
  const kept = new Set(levelKeys(newTemplate));
  const removed = levelKeys(JSON.parse(live.template)).filter((level) => !kept.has(level));
  if (!removed.length) return;
  const onLevel = get<{ n: number }>(d.db, `SELECT COUNT(*) AS n FROM assignments WHERE block_id = ? AND level IN (${removed.map(() => "?").join(", ")})`, row.id, ...removed.map(Number))?.n ?? 0;
  const usage = workshopUsage(d.db, row.id);
  if (onLevel + usage.releases + usage.series + usage.plans === 0) return;
  const parts = [onLevel ? `${onLevel} Hausaufgabe${onLevel === 1 ? "" : "n"} auf ${removed.length === 1 ? "dieser Stufe" : "diesen Stufen"}` : "", usage.releases ? `${usage.releases} Freigabe${usage.releases === 1 ? "" : "n"} zum Üben` : "", usage.series ? `${usage.series} Aufgabenserie${usage.series === 1 ? "" : "n"}` : "", usage.plans ? `${usage.plans} Trainingsplan${usage.plans === 1 ? "" : "pläne"}` : ""].filter(Boolean);
  throw new HttpError(409,
    `Die neue Version hat ${removed.length === 1 ? "die Stufe" : "die Stufen"} ${removed.join(", ")} nicht mehr, die Übung wird aber verwendet: ${parts.join(", ")}. Kinder können ${removed.length === 1 ? "diese Stufe" : "diese Stufen"} dann nicht mehr üben. Zum Freigeben trotzdem bestätige ausdrücklich (${confirmName} = true).`,
    { removedLevels: removed.map(Number), usage });
}

export async function publishBlock(d: WorkshopDeps, user: UserRow | null, id: string, version?: number, opts: { confirm?: boolean; confirmName?: string; signal?: AbortSignal } = {}): Promise<WorkshopBlockDetail> {
  const u = requireWorkshop(d, user);
  if (!isMod(d, u)) throw new HttpError(403, "Freigeben darf nur die Aufgaben-Moderation (oder ein Admin).");
  const row = loadBlock(d, u, id);
  if (row.replaces && !isAdminUser(d, u)) throw new HttpError(403, "Eine Übung, die eine eingebaute ersetzt, darf nur ein Admin freigeben.");
  // Nicht-Admins geben NUR die eingereichte Version frei (Status „eingereicht“) – auch bei schon freigegebenen oder zurückgezogenen
  // Übungen muss die neue Fassung erst eingereicht werden. Admins dürfen ausdrücklich genannte Versionen freigeben.
  // („Ein Moderator reicht“ – ein Vier-Augen-Prinzip ist bewusst nicht vorgesehen.)
  if (!isAdminUser(d, u)) {
    const submitted = row.status === "submitted" ? row.submitted_version : null;
    if (submitted === null) {
      if (row.status === "draft" && version === undefined) throw new HttpError(409, "Dieser Entwurf ist noch nicht eingereicht. Die Autor:in reicht ihn zuerst ein (Einreichen), dann kann er freigegeben werden.");
      throw new HttpError(409, version === undefined ? "Es ist keine Version eingereicht. Die Autor:in reicht die neue Fassung zuerst ein (Einreichen)." : `Version ${version} ist nicht eingereicht. Die Autor:in reicht die Fassung zuerst ein (Einreichen), dann kann sie freigegeben werden.`);
    }
    if (version !== undefined && version !== submitted) throw new HttpError(409, `Version ${version} ist nicht eingereicht (eingereicht ist Version ${submitted}). Freigegeben werden kann nur die eingereichte Version.`);
  }
  // Freigegeben wird die genannte Version, sonst die eingereichte – nie stillschweigend „die neueste“
  const v = version ?? (row.status === "submitted" ? row.submitted_version : null);
  if (v === null || v === undefined) throw new HttpError(400, "Bitte nenne die Version, die freigegeben werden soll (version). Ohne Angabe gilt die eingereichte Version. Diese Übung ist aber nicht eingereicht.");
  const stored = versionRow(d, id, v);
  if (!stored) throw new HttpError(404, "Diese Version gibt es nicht.");
  requireLevelsKept(d, row, JSON.parse(stored.template), opts.confirm === true, opts.confirmName ?? "confirm");
  const report = await testStored(d, id, v, u.id, "moderation", opts.signal);
  if (!report.ok) throw new HttpError(409, failMessage(report, "Freigeben nicht möglich"));
  await requireAllBuiltinLevels(row, JSON.parse(stored.template), "Freigeben nicht möglich");
  requireImages(d, stored.template, "Freigeben nicht möglich");
  const [c, tm] = await Promise.all([loadContent(), loadTemplateModule()]);
  const now = nowIso();
  // Erst in der Datenbank (Transaktion), dann einhängen – schlägt irgendein Schritt fehl, bleibt alles wie vorher.
  try {
    transaction(d.db, () => {
      // Der Prüflauf war asynchron: hat inzwischen jemand eingereicht, zurückgezogen oder freigegeben, nicht auf Altem aufsetzen
      const current = get<BlockRow>(d.db, "SELECT * FROM workshop_blocks WHERE id = ?", id);
      if (!current || current.status !== row.status || current.published_version !== row.published_version || current.submitted_version !== row.submitted_version) {
        throw new HttpError(409, "Während der Prüfung hat sich der Stand der Übung geändert (eingereicht, freigegeben oder zurückgezogen). Bitte lade sie neu und prüfe, was freigegeben werden soll.");
      }
      run(d.db, "UPDATE workshop_blocks SET status = 'published', published_version = ?, published_at = ?, published_by = ?, submitted_version = NULL, updated_at = ? WHERE id = ?", v, now, u.id, now, id);
      const error = goLive(c, tm, d, row, v);
      if (error) throw new HttpError(409, "Freigeben nicht möglich: " + error);
    });
  } catch (error) {
    restoreLive(c, tm, d, row);
    throw error;
  }
  invalidatePublished(d.db);
  await refreshCatalog(d.catalog, d.db);
  return getBlock(d, u, id);
}

export async function unpublishBlock(d: WorkshopDeps, user: UserRow | null, id: string, opts: { confirm?: boolean; confirmName?: string } = {}): Promise<WorkshopBlockDetail> {
  const u = requireWorkshop(d, user);
  if (!isMod(d, u)) throw new HttpError(403, "Zurückziehen darf nur die Aufgaben-Moderation (oder ein Admin).");
  const row = loadBlock(d, u, id);
  if (row.replaces && !isAdminUser(d, u)) throw new HttpError(403, "Eine Übung, die eine eingebaute ersetzt, darf nur ein Admin zurückziehen.");
  if (row.published_version === null) throw new HttpError(409, "Diese Übung ist nicht freigegeben.");
  // Wird sie noch gebraucht? Dann nur mit ausdrücklicher Bestätigung (Kinder sehen sie danach nicht mehr)
  const usage = workshopUsage(d.db, id, u.id);
  if (usage.total > 0 && opts.confirm !== true) {
    throw new HttpError(409, `Diese Übung wird noch verwendet: ${usage.summary}. Nach dem Zurückziehen können Kinder sie dort nicht mehr üben (bisherige Ergebnisse bleiben). Zum Zurückziehen bestätige ausdrücklich (${opts.confirmName ?? "confirm"} = true).`, { usage });
  }
  const c = await loadContent();
  transaction(d.db, () => {
    run(d.db, "UPDATE workshop_blocks SET status = 'archived', published_version = NULL, submitted_version = NULL, updated_at = ? WHERE id = ?", nowIso(), id);
  });
  c.unregisterWorkshopBlock(id);
  invalidatePublished(d.db);
  await refreshCatalog(d.catalog, d.db);
  return getBlock(d, u, id);
}

export function commentBlock(d: WorkshopDeps, user: UserRow | null, id: string, text: unknown): WorkshopBlockDetail {
  const u = requireWorkshop(d, user);
  loadBlock(d, u, id);
  const clean = typeof text === "string" ? text.trim() : "";
  if (!clean) throw new HttpError(400, "Der Kommentar ist leer.");
  if (clean.length > 2000) throw new HttpError(400, "Der Kommentar ist zu lang (höchstens 2000 Zeichen).");
  rateLimit(`ws-comment:${u.id}`, COMMENTS_PER_MINUTE, 60_000, "Du schreibst gerade sehr viele Kommentare. Bitte warte eine Minute.");
  const now = nowIso();
  run(d.db, "INSERT INTO workshop_comments (id, block_id, author_id, text, created_at) VALUES (?, ?, ?, ?, ?)", newId(), id, u.id, clean, now);
  run(d.db, "UPDATE workshop_blocks SET updated_at = ? WHERE id = ?", now, id);
  return getBlock(d, u, id);
}

const REPORT_TASK_CHARS = 400;
/** Wie viel vom gemeldeten Schritt höchstens vollständig gezeigt wird */
const REPORT_STEP_CHARS = 700;

const INPUT_KIND_LABEL: Record<string, string> = {
  number: "Zahl", select: "Auswahl", choice: "Ankreuzen", sort: "Sortieren", match: "Zuordnen", bar: "Säule", point: "Punkt", angle: "Winkel",
  pie: "Kreis", strip: "Streifen", gridpoint: "Gitterpunkt", shade: "Färben", circle: "Kreis zeichnen", interval: "Intervall", term: "Term", equation: "Gleichung", eqchain: "Umformung",
};

/**
 * Aufgabentext für die Meldung: der gemeldete Schritt steht immer vollständig da (so lang er ist, bis REPORT_STEP_CHARS),
 * der Rest davor (Einleitung, frühere Schritte) wird auf den verbleibenden Platz gekürzt; spätere Schritte entfallen.
 */
function reportTaskText(task: Parameters<typeof taskText>[0], stepIndex: number): string {
  const flat = (t: string) => t.replace(/\s+/g, " ").trim();
  const full = taskText(task, false).frage;
  const parts = full.split(/\n(?=Schritt \d+: )/);
  if (task.steps.length < 2 || parts.length < 2) {
    const one = flat(full);
    return one.length > REPORT_TASK_CHARS ? one.slice(0, REPORT_TASK_CHARS - 1) + "…" : one;
  }
  // vor dem ersten „Schritt 1:“ kann die Einleitung stehen (ein Abschnitt mehr als Schritte)
  const lead = Math.max(0, parts.length - task.steps.length);
  const at = Math.min(Math.max(stepIndex, 0), task.steps.length - 1) + lead;
  let step = flat(parts[at] ?? "");
  if (step.length > REPORT_STEP_CHARS) step = step.slice(0, REPORT_STEP_CHARS - 1) + "…";
  const budget = Math.max(0, REPORT_TASK_CHARS - step.length);
  let before = flat(parts.slice(0, at).join(" "));
  if (before.length > budget) before = budget > 20 ? before.slice(0, budget - 1) + "…" : "";
  return before ? `${before} ${step}` : step;
}

/**
 * Bezug einer Meldung zur Aufgabe – ohne Person. Der mitgeschickte Aufgabentext (context.task) kommt ungeprüft vom Meldenden
 * (auch anonym) und wird hier NIE angezeigt: Stufe, Schritt und Version stehen immer da; Aufgabentext und Eingaben nur, wenn die
 * Meldung den Zufallswert (context.seed) der Aufgabe mitbrachte – dann wird die Aufgabe aus der freigegebenen Vorlage der
 * gemeldeten Version neu erzeugt. Die Eingaben sind Text der meldenden Person (durch den Namensfilter).
 */
async function reportReference(d: WorkshopDeps, blockId: string, r: { category?: string; level: number | null; step_index: number | null; context_json: string | null }, filter: ((text: string) => string) | null): Promise<Pick<WorkshopBlockReport, "task" | "step" | "inputs" | "version" | "hintText" | "feedbackText">> {
  let ctx: ReportContext | null = null;
  try { ctx = r.context_json ? JSON.parse(r.context_json) as ReportContext : null; } catch { ctx = null; }
  const version = typeof ctx?.workshopVersion === "number" ? ctx.workshopVersion : null;
  const base = { task: null, step: r.step_index === null ? null : r.step_index + 1, inputs: null, version, hintText: null as string | null, feedbackText: null as string | null };
  const seed = ctx?.seed;
  if (version === null || typeof seed !== "number" || !Number.isInteger(seed) || (r.level !== 1 && r.level !== 2 && r.level !== 3)) return base;
  const stored = versionRow(d, blockId, version);
  if (!stored) return base;
  try {
    const [c, tm] = await Promise.all([loadContent(), loadTemplateModule()]);
    const task = c.taskFromSeed(tm.templateBlockDef(blockId, tm.normalizeTemplate(JSON.parse(stored.template))), r.level, seed);
    const text = reportTaskText(task, r.step_index ?? 0);
    let inputs: string[] | null = null;
    const step = task.steps[r.step_index ?? 0];
    const offsetOf = (index: number) => {
      const before = r.step_index ?? 0;
      return (before > 0 ? taskText({ ...task, steps: task.steps.slice(0, before) }, false).loesungen.length : 0) + index + 1;
    };
    if (step && Array.isArray(ctx?.inputs)) {
      const gaps = collectGaps(step);
      // Der Aufgabentext nummeriert die Felder über alle Schritte durch ([1], [2] …) – die Eingaben zählen ab dem ersten Feld dieses Schritts weiter
      const before = r.step_index ?? 0;
      const offset = before > 0 ? taskText({ ...task, steps: task.steps.slice(0, before) }, false).loesungen.length : 0;
      // „Feld 2: 60“ – so ist klar, welche Eingabe zu welchem Feld gehört
      const shown = ctx!.inputs!.map((input, index) => ({ index, text: inputText(gaps[index], input) })).filter((e): e is { index: number; text: string } => e.text !== null).map((e) => `Feld ${offset + e.index + 1} (${INPUT_KIND_LABEL[ctx!.inputs![e.index]?.kind ?? ""] ?? "Eingabe"}, Schritt ${before + 1}): ${filter ? filter(e.text) : e.text}`);
      if (shown.length) inputs = shown;
    }
    // Tipp und Rückmeldung, die das Kind zu diesem Schritt sah (aus Vorlage und Seed neu erzeugt; Autor:innen-Text, aber mit Namensfilter wie der übrige Kontext)
    const flatText = (t: string) => (filter ? filter(t) : t).replace(/\s+/g, " ").trim();
    let hintText: string | null = null;
    let feedbackText: string | null = null;
    if (step && (r.category === "hint" || ctx?.hintShown) && step.hint) hintText = flatText(step.hint).slice(0, 600);
    if (step && Array.isArray(ctx?.inputs) && (r.category === "feedback" || r.category === "solution" || ctx?.whyShown)) {
      try {
        const lines: string[] = [];
        checkStep(step, ctx!.inputs!).forEach((v, index) => {
          if (v.status !== "error" && v.status !== "remark") return;
          const bits = [v.message, "why" in v ? v.why : undefined, "rule" in v ? v.rule : undefined, "next" in v ? v.next : undefined].filter((x): x is string => typeof x === "string" && x.trim() !== "");
          if (bits.length) lines.push(`Feld ${offsetOf(index)}: ${bits.map(flatText).join(" – ")}`);
        });
        if (lines.length) feedbackText = lines.join("\n").slice(0, 1200);
      } catch { /* Eingaben passen nicht zur Vorlage: ohne Rückmeldung */ }
    }
    return { ...base, task: text, inputs, hintText, feedbackText };
  } catch { return base; /* Vorlage lässt sich nicht (mehr) erzeugen: ohne Text */ }
}

export interface BlockReportOptions {
  /** Namensfilter immer anwenden (MCP: pseudonymisiert, auch für Moderation und Admin) */
  pseudonymize?: boolean;
}

/**
 * Meldungen „Ergibt keinen Sinn?“ zu einer Werkstatt-Übung – für Autor:in und Moderation, ohne Angaben zur meldenden Person.
 * Freitext und Eingaben sind fremder Inhalt (foreignText): Autor:innen bekommen ihn mit Namensfilter (siehe server/workshop-namefilter.ts),
 * die Moderation in der Weboberfläche wörtlich, über MCP (`pseudonymize`) immer gefiltert.
 */
export async function blockReports(d: WorkshopDeps, user: UserRow | null, id: string, opts: BlockReportOptions = {}): Promise<WorkshopBlockReport[]> {
  const u = requireWorkshop(d, user);
  const row = loadBlock(d, u, id);
  if (!mayReadReports(d, u, row)) throw new HttpError(403, "Meldungen zu einer Übung sehen die Autor:in und die Aufgaben-Moderation.");
  const filter = opts.pseudonymize || !isMod(d, u) ? makeNameFilter(d.db) : null;
  const rows = all<{ id: string; created_at: string; category: string; level: number | null; step_index: number | null; comment: string; verdict: ReportVerdict | null; status: string; context_json: string | null }>(
    d.db, "SELECT id, created_at, category, level, step_index, comment, verdict, status, context_json FROM reports WHERE block_id = ? AND kind = 'report' ORDER BY created_at DESC LIMIT 200", id,
  );
  const seenAt = get<{ seen_at: string }>(d.db, "SELECT seen_at FROM workshop_report_seen WHERE user_id = ? AND block_id = ?", u.id, id)?.seen_at ?? "";
  const out: WorkshopBlockReport[] = [];
  for (const r of rows) {
    out.push({
      id: r.id, createdAt: r.created_at, category: r.category, level: r.level, comment: filter && r.comment ? filter(r.comment) : r.comment, verdict: r.verdict ?? null, status: r.status,
      foreignText: true, isNew: r.created_at > seenAt, ...(await reportReference(d, id, r, filter)),
    });
  }
  return out;
}

/** Meldungen als gelesen markieren (Autor:in oder Moderation); danach zählt `newReports` wieder ab 0 */
export function markReportsSeen(d: WorkshopDeps, user: UserRow | null, id: string): { newReports: number } {
  const u = requireWorkshop(d, user);
  const row = loadBlock(d, u, id);
  if (!mayReadReports(d, u, row)) throw new HttpError(403, "Meldungen zu einer Übung sehen die Autor:in und die Aufgaben-Moderation.");
  run(d.db, "INSERT INTO workshop_report_seen (user_id, block_id, seen_at) VALUES (?, ?, ?) ON CONFLICT(user_id, block_id) DO UPDATE SET seen_at = excluded.seen_at", u.id, id, nowIso());
  return { newReports: 0 };
}

/** Nutzung einer Übung im Schulalltag (nur Moderation) */
export function blockUsage(d: WorkshopDeps, user: UserRow | null, id: string): WorkshopUsage {
  const u = requireWorkshop(d, user);
  if (!isMod(d, u)) throw new HttpError(403, "Die Nutzung einer Übung sieht die Aufgaben-Moderation (oder ein Admin).");
  loadBlock(d, u, id);
  return workshopUsage(d.db, id, u.id);
}

export function deleteBlock(d: WorkshopDeps, user: UserRow | null, id: string): void {
  const u = requireWorkshop(d, user);
  const row = loadBlock(d, u, id);
  if (!canOf(d, u, row, latestVersion(d, id)).delete) throw new HttpError(409, "Gelöscht werden können nur Entwürfe, die nie freigegeben waren.");
  run(d.db, "DELETE FROM workshop_blocks WHERE id = ?", id);
}

export async function moveBlock(d: WorkshopDeps, user: UserRow | null, id: string, sectionId: unknown): Promise<WorkshopBlockDetail> {
  const u = requireWorkshop(d, user);
  if (!isTopics(d, u) && !isAdminUser(d, u)) throw new HttpError(403, "Übungen verschieben darf nur die Themen-Moderation (oder ein Admin).");
  const row = loadBlock(d, u, id);
  if (row.replaces) throw new HttpError(409, "Eine Übung, die eine eingebaute ersetzt, bleibt in deren Abschnitt.");
  const target = await requireSection(sectionId);
  const [c, tm] = await Promise.all([loadContent(), loadTemplateModule()]);
  try {
    transaction(d.db, () => {
      run(d.db, "UPDATE workshop_blocks SET section_id = ?, updated_at = ? WHERE id = ?", target, nowIso(), id);
      if (row.published_version !== null) {
        const error = goLive(c, tm, d, { id, section_id: target }, row.published_version);
        if (error) throw new HttpError(409, error);
      }
    });
  } catch (error) {
    if (row.published_version !== null) restoreLive(c, tm, d, row);
    throw error;
  }
  invalidatePublished(d.db);
  // auch zurückgezogene Übungen stehen mit ihrem Abschnitt im Katalog
  await refreshCatalog(d.catalog, d.db);
  return getBlock(d, u, id);
}

// ---------------------------------------------------------------------------
// Freigegebene Übungen (öffentlich) und Start des Servers

/** Zwischenspeicher des öffentlichen Pakets (Text + ETag) je Datenbank; Freigeben/Zurückziehen/Verschieben/Abschnitte machen ihn ungültig */
const publishedCache = new WeakMap<object, { text: string; etag: string }>();
export const invalidatePublished = (db: object) => { publishedCache.delete(db); };

function publishedCached(d: Pick<WorkshopDeps, "db">): { text: string; etag: string } {
  let hit = publishedCache.get(d.db);
  if (!hit) {
    const text = JSON.stringify(publishedBundle(d));
    hit = { text, etag: `"${crypto.createHash("sha1").update(text).digest("hex").slice(0, 20)}"` };
    publishedCache.set(d.db, hit);
  }
  return hit;
}

export function publishedBundle(d: Pick<WorkshopDeps, "db">): WorkshopPublishedBundle {
  const blocks = all<BlockRow & { template: string; version: number }>(
    d.db,
    `SELECT b.*, v.template, v.version FROM workshop_blocks b JOIN workshop_versions v ON v.block_id = b.id AND v.version = b.published_version
     WHERE b.published_version IS NOT NULL ORDER BY b.published_at, b.rowid`,
  ).map((r): WorkshopPublished => ({ id: r.id, sectionId: r.section_id, replaces: Boolean(r.replaces), version: r.version, template: JSON.parse(r.template) }));
  const sections = all<SectionRow>(d.db, "SELECT * FROM workshop_sections ORDER BY created_at, rowid").map(sectionDto);
  // Textkorrekturen eingebauter Übungen ohne Namen (das Paket ist öffentlich)
  const textFixes = allTextFixes(d.db).map(({ updatedBy: _by, ...fix }) => fix);
  return { blocks, sections, ...(textFixes.length ? { textFixes } : {}) };
}

/** Beim Start: freigegebene Werkstatt-Übungen und Abschnitte im Inhalts-Modul und im Katalog einhängen */
export async function loadWorkshopIntoContent(d: Pick<WorkshopDeps, "db" | "catalog">): Promise<{ blocks: number; sections: number }> {
  const [c, tm] = await Promise.all([loadContent(), loadTemplateModule()]);
  const bundle = publishedBundle(d);
  let sections = 0;
  let blocks = 0;
  for (const s of bundle.sections) {
    const error = c.registerWorkshopSection(s);
    if (error) console.warn(`[werkstatt] Abschnitt ${s.id}: ${error}`); else sections++;
  }
  for (const b of bundle.blocks) {
    const error = c.registerWorkshopBlock({ id: b.id, sectionId: b.sectionId, template: tm.normalizeTemplate(b.template as never) });
    if (error) console.warn(`[werkstatt] Übung ${b.id}: ${error}`); else blocks++;
  }
  await refreshCatalog(d.catalog, d.db);
  return { blocks, sections };
}

// ---------------------------------------------------------------------------
// Routen

/** If-None-Match auswerten: Liste, „*“ und schwache Validatoren (W/"…" – gzip-Proxys machen aus dem ETag einen schwachen) */
export function etagMatches(header: string | undefined | null, etag: string): boolean {
  if (!header) return false;
  const bare = (value: string) => value.trim().replace(/^W\//, "");
  return header.trim() === "*" || header.split(",").some((candidate) => bare(candidate) === bare(etag));
}

export function workshopRoutes(d: WorkshopDeps) {
  const app = new Hono<AppEnv>();
  const body = readJson;
  const optBody = async (c: Context): Promise<Record<string, unknown>> => {
    try { const parsed = await c.req.json(); return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}; } catch { return {}; }
  };
  const me = (c: Context<AppEnv>) => c.get("user");
  const versionParam = (raw: unknown): number | undefined => {
    if (raw === undefined || raw === null || raw === "") return undefined;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Die Version muss eine ganze Zahl ab 1 sein.");
    return n;
  };

  // öffentlich: freigegebene Übungen für alle (auch Schüler:innen, ohne Anmeldung)
  // „no-cache“ = der Browser darf zwischenspeichern, fragt aber jedes Mal nach (ETag → 304): Freigeben und Zurückziehen
  // wirken sofort, nicht erst nach einer Minute
  app.get("/published", (c) => {
    const { text, etag } = publishedCached(d);
    c.header("Cache-Control", "no-cache");
    c.header("ETag", etag);
    if (etagMatches(c.req.header("if-none-match"), etag)) return c.body(null, 304);
    c.header("Content-Type", "application/json; charset=UTF-8");
    return c.body(text);
  });

  app.get("/blocks", (c) => c.json(listBlocks(d, me(c), c.req.query("status"))));
  app.post("/blocks", async (c) => c.json(await createBlock(d, me(c), await body(c)), 201));
  app.get("/blocks/:id", (c) => c.json(getBlock(d, me(c), c.req.param("id"), versionParam(c.req.query("version")))));
  app.put("/blocks/:id", async (c) => c.json(await saveVersion(d, me(c), c.req.param("id"), await body(c))));
  app.get("/blocks/:id/reports", async (c) => c.json(await blockReports(d, me(c), c.req.param("id"))));
  app.post("/blocks/:id/reports/seen", (c) => c.json(markReportsSeen(d, me(c), c.req.param("id"))));
  app.get("/blocks/:id/usage", (c) => c.json(blockUsage(d, me(c), c.req.param("id"))));
  app.delete("/blocks/:id", (c) => { deleteBlock(d, me(c), c.req.param("id")); return c.json({ ok: true }); });
  app.post("/blocks/:id/test", async (c) => c.json(await testBlock(d, me(c), c.req.param("id"), (await optBody(c)).template, c.req.raw.signal)));
  app.post("/blocks/:id/submit", async (c) => c.json(await submitBlock(d, me(c), c.req.param("id"), c.req.raw.signal)));
  app.post("/blocks/:id/publish", async (c) => {
    const input = await optBody(c);
    return c.json(await publishBlock(d, me(c), c.req.param("id"), versionParam(input.version), { confirm: input.confirm === true, signal: c.req.raw.signal }));
  });
  app.post("/blocks/:id/unpublish", async (c) => c.json(await unpublishBlock(d, me(c), c.req.param("id"), { confirm: (await optBody(c)).confirm === true })));
  app.post("/blocks/:id/comments", async (c) => c.json(commentBlock(d, me(c), c.req.param("id"), (await body(c)).text), 201));
  app.put("/blocks/:id/section", async (c) => c.json(await moveBlock(d, me(c), c.req.param("id"), (await body(c)).sectionId)));

  app.get("/sections", (c) => c.json(listSections(d, me(c))));
  app.post("/sections", async (c) => c.json(await createSection(d, me(c), await body(c)), 201));
  app.patch("/sections/:id", async (c) => c.json(await renameSection(d, me(c), c.req.param("id"), (await body(c)).title)));
  app.delete("/sections/:id", async (c) => { await deleteSection(d, me(c), c.req.param("id")); return c.json({ ok: true }); });

  return app;
}
