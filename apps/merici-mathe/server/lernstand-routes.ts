// Endpunkte für Lernstand, Seite eines Kindes, „Mein Fortschritt“ und Export (KONZEPT 10 und 8.4).
// Rechte: Lehrkräfte brauchen Einsicht in die Klasse (owner oder geteilt, requireClassAccess), das Kind muss Mitglied
// sein. Kinder sehen nur sich selbst (/me/progress).

import { Hono, type Context } from "hono";
import { DEFAULT_TALK_OPTIONS, type TeacherLernstandOverview } from "../src/shared/lernstand.ts";
import type { PracticeSheet } from "../src/shared/api-types.ts";
import type { Level } from "../src/content/types.ts";
import { mistakeCode } from "../src/content/progress.ts";
import type { AppEnv } from "./api.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { listClassesFor, requireClassAccess } from "./access.ts";
import { all, get, type Db, type UserRow } from "./db.ts";
import type { BlockCatalog, TaskFactory } from "./blocks.ts";
import {
  buildBlockStand, cachedClassCtx, chapterFocus, classChapters, buildHistory, buildMistakes, buildMyProgress, buildProblem, buildProfile, kidCtx, mistakeExample,
  resolveRange,
} from "./lernstand.ts";
import { classErrors, errorBlockIds, type ClassErrorExample } from "@schule/luecken/server/fehler-klasse.ts";
import type { Klassenkapitel } from "@schule/kern/src/shared/klassenkapitel.ts";
import { localDate } from "@schule/kern/server/dashboard.ts";
import { cached, cachedAsync, cachedJson, cachedJsonAsync, cachedKidJson, classTag } from "@schule/kern/server/cache.ts";
import { classComputeOf, createClassCompute, overviewKey } from "@schule/kern/server/class-compute.ts";
import { freshPraise } from "@schule/kern/server/praise.ts";
import { kidListIds, parseKidListShow, stepsWithin } from "@schule/kern/server/kid-list.ts";
import { classYearStats } from "@schule/kern/server/admin-school.ts";
import { checkPreviewLimit, classBlockCsv, classChapterCsv, compileTypst, logExport, templatePath, parseTalkOptions, previewKey, renderTalkSheet, slug, studentCsv, talkExample, talkSheetData, talkSheetPreview } from "./export.ts";
import { taskShort } from "./mcp/tasktext.ts";
import { classExportData, classWorkbook } from "@schule/kern/server/export-class.ts";
import { classCodesXlsx } from "@schule/kern/server/class-codes.ts";
import { buildXlsx } from "@schule/kern/server/xlsx.ts";
import { pseudonyms } from "./mcp/anon.ts";
import { classStudentIds } from "./mcp/results.ts";
import type { Task } from "../src/content/types.ts";

export interface LernstandDeps {
  db: Db;
  catalog: BlockCatalog;
  builtinSheets: readonly PracticeSheet[];
  makeTask?: TaskFactory;
  /** für die Codes der Kinder (dieselben Pseudonyme wie im Merici-Zugang für KI-Assistenten, mcp/anon.ts) */
  secret?: string;
}

function teacher(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

const range = (c: Context) => resolveRange({ zeitraum: c.req.query("zeitraum"), von: c.req.query("von"), bis: c.req.query("bis") }, localDate(new Date()));

function requireMember(db: Db, classId: string, studentId: string) {
  if (!get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", classId, studentId)) throw new HttpError(404, "Dieses Kind ist nicht in der Klasse.");
}

const attachment = (name: string) => `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`;

export function lernstandRoutes({ db, catalog, builtinSheets, makeTask, secret }: LernstandDeps) {
  const app = new Hono<AppEnv>();
  // Rechenhaus der Klassen-Auswertungen (Worker-Thread; kern/server/class-compute.ts), von createApp angelegt
  const compute = classComputeOf(db) ?? createClassCompute({ db, catalog, builtinSheets, useWorker: false });

  /** Klasse prüfen (Einsicht) */
  const access = (c: Context<AppEnv>) => {
    const user = teacher(c);
    const classId = c.req.param("id")!;
    requireClassAccess(db, classId, user, "view");
    return { user, classId };
  };
  /** Klasse prüfen (Einsicht) und Kontext laden (aus dem Zwischenspeicher, nur lesen) */
  const withClass = (c: Context<AppEnv>) => {
    const { user, classId } = access(c);
    return { user, classId, ctx: cachedClassCtx(db, catalog, builtinSheets, classId) };
  };
  const ctxOf = (classId: string) => cachedClassCtx(db, catalog, builtinSheets, classId);

  // Startseite: je eigener Klasse der Lernstand in Kürze (dieselben Regeln wie die Klassenseite)
  app.get("/lernstand/uebersicht", async (c) => {
    const user = teacher(c);
    const r = range(c);
    // Zwischenspeicher je Klasse (nicht je Lehrkraft; 60 s, ungültig bei neuer Runde der Klasse und jeder anderen Änderung, cache.ts);
    // gerechnet im Worker (class-compute.ts), gleichzeitige Anfragen teilen sich die Berechnung
    const classes = listClassesFor(db, user).filter((info) => info.access !== "none" && !info.hidden);
    const rows = await Promise.all(classes.map(async (info) => {
      const rest = JSON.parse(await cachedAsync(db, "overview", overviewKey(info.id, r), [classTag(info.id)], () => compute.run({ kind: "overview", classId: info.id, range: r }), { max: 80 }));
      return { classId: info.id, name: info.name, lessonDays: info.lessonDays ?? [], ...rest } as TeacherLernstandOverview["classes"][number];
    }));
    const out = { classes: rows };
    // „Loben“: diese Woche Gelobte und schon gelobte Anlässe heraus – nach dem Zwischenspeicher, damit ein gerade geschicktes Lob sofort wirkt
    return c.json({ classes: out.classes.map((cl) => ({ ...cl, praise: freshPraise(db, cl.classId, cl.praise) })) });
  });

  // Klassenübersicht oben: Aufgaben, sicher geworden, Hausaufgaben pünktlich seit Schuljahresbeginn
  app.get("/classes/:id/jahr", (c) => {
    const { classId } = access(c);
    return cachedJson(c, db, [classTag(classId)], () => classYearStats(ctxOf(classId)));
  });

  app.get("/classes/:id/lernstand", (c) => {
    const { classId } = access(c);
    return cachedJsonAsync(c, db, [classTag(classId)], () => compute.run({ kind: "lernstand", classId, range: range(c) }));
  });

  app.get("/classes/:id/lernstand/kinder", (c) => {
    const { classId } = access(c);
    return cachedJsonAsync(c, db, [classTag(classId)], () => compute.run({ kind: "kinder", classId, range: range(c), kapitel: c.req.query("kapitel") ?? null }));
  });

  app.get("/classes/:id/lernstand/raster", (c) => {
    const { classId } = access(c);
    return cachedJsonAsync(c, db, [classTag(classId)], () => compute.run({ kind: "raster", classId, range: range(c), kapitel: c.req.query("kapitel") ?? null }));
  });

  app.get("/classes/:id/lernstand/uebung/:blockId", (c) => {
    const { ctx } = withClass(c);
    const stand = buildBlockStand(ctx, c.req.param("blockId"), range(c), c.req.query("kinder")?.split(",").filter(Boolean));
    if (!stand) throw new HttpError(404, "Diese Übung gibt es nicht.");
    return c.json(stand);
  });

  // Häufige Fehler der Klasse: Fehlerarten je Kapitel/Abschnitt/Übung im Zeitraum, mit betroffenen Kindern (server/fehler-klasse.ts);
  // die Hausaufgabenseite fragt mit „?uebung=…&aufgabe=<id>&zeitraum=frei&von=<gestellt am>“ und ggf. „&kinder=…“
  app.get("/classes/:id/lernstand/fehler", (c) => {
    const { ctx, classId } = withClass(c);
    const blockIds = errorBlockIds(ctx, { chapter: c.req.query("kapitel"), section: c.req.query("abschnitt"), blockId: c.req.query("uebung") });
    const example: ClassErrorExample = (blockId, level, code) => mistakeExample(makeTask, blockId, level, code, (task) => taskShort(task as Task, 420), mistakeCode);
    // „?kinder=a,b“: nur diese Schüler:innen (Häufige Fehler in einer Hausaufgabe an einzelne)
    const only = c.req.query("kinder")?.split(",").filter(Boolean);
    // „?aufgabe=<id>“: nur Runden dieser Hausaufgabe (verteilte Stufe, erst nach dem Verteilen); fremde Hausaufgabe: 404
    const assignmentId = c.req.query("aufgabe") || undefined;
    if (assignmentId && !get(db, "SELECT 1 AS x FROM assignments WHERE id = ? AND class_id = ?", assignmentId, classId)) throw new HttpError(404, "Diese Hausaufgabe gibt es in der Klasse nicht.");
    return c.json(classErrors(ctx, catalog, range(c), blockIds, example, only?.length ? only : undefined, assignmentId));
  });

  app.get("/classes/:id/problems/:blockId", (c) => {
    const { ctx } = withClass(c);
    const blockId = c.req.param("blockId");
    const example = (level: Level, code: string) => mistakeExample(makeTask, blockId, level, code, (task) => taskShort(task as Task, 420), mistakeCode);
    const detail = buildProblem(ctx, blockId, range(c), example);
    if (!detail) throw new HttpError(404, "Diese Übung gibt es nicht.");
    return c.json(detail);
  });

  app.get("/classes/:id/students/:sid/profile", (c) => {
    const { ctx, classId } = withClass(c);
    const sid = c.req.param("sid");
    requireMember(db, classId, sid);
    const profile = buildProfile(ctx, sid, range(c), talkExample(makeTask));
    if (!profile) throw new HttpError(404, "Dieses Kind ist nicht in der Klasse.");
    // aus der gefilterten Schülerliste geöffnet („?zeigen=lange|loben“): Blättern nur innerhalb dieser Liste
    const show = parseKidListShow(c.req.query("zeigen"));
    const steps = show ? stepsWithin(ctx.students, kidListIds(db, ctx, show), sid) : null;
    return c.json(steps ? { ...profile, ...steps } : profile);
  });

  app.get("/classes/:id/students/:sid/history/:blockId", (c) => {
    const user = teacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    requireMember(db, classId, c.req.param("sid"));
    const history = buildHistory(db, catalog, c.req.param("sid"), c.req.param("blockId"));
    if (!history) throw new HttpError(404, "Diese Übung gibt es nicht.");
    return c.json(history);
  });

  app.get("/classes/:id/students/:sid/mistakes", (c) => {
    const { ctx, classId } = withClass(c);
    const sid = c.req.param("sid");
    requireMember(db, classId, sid);
    return c.json(buildMistakes(db, ctx, sid, range(c)));
  });

  // --- Export --------------------------------------------------------------

  app.get("/classes/:id/export.csv", (c) => {
    const { user, classId, ctx } = withClass(c);
    const r = range(c);
    const level = c.req.query("level") === "block" ? "block" : "chapter";
    const pseudo = c.req.query("pseudo") === "1";
    logExport(db, { teacherId: user.id, classId, format: "csv", level, pseudo, range: r });
    const body = level === "block" ? classBlockCsv(db, ctx, r, pseudo) : classChapterCsv(ctx, r, pseudo);
    const name = `${slug(ctx.className)}_lernstand_${level === "block" ? "uebungen" : "kapitel"}_${r.from}_${r.to}.csv`;
    return c.body(body, 200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": attachment(name), "Cache-Control": "no-store" });
  });

  // Klasse als PDF (Typst, server/typst/klasse.typ): Überblick, Raster je Kapitel, Kinder
  app.get("/classes/:id/export.pdf", async (c) => {
    const { user, classId, ctx } = withClass(c);
    const r = range(c);
    const pseudo = c.req.query("pseudo") === "1";
    logExport(db, { teacherId: user.id, classId, format: "pdf", level: "klasse", pseudo, range: r });
    const { file } = await compileTypst(classExportData(ctx, r, pseudo), templatePath("klasse.typ"));
    const name = `${slug(ctx.className)}_lernstand_${r.from}_${r.to}.pdf`;
    return c.body(new Uint8Array(file), 200, { "Content-Type": "application/pdf", "Content-Disposition": attachment(name), "Cache-Control": "no-store" });
  });

  // Klasse als Excel-Arbeitsmappe (öffnet auch in Numbers und LibreOffice); im Protokoll als Tabellen-Export (csv/xlsx)
  app.get("/classes/:id/export.xlsx", (c) => {
    const { user, classId, ctx } = withClass(c);
    const r = range(c);
    const pseudo = c.req.query("pseudo") === "1";
    logExport(db, { teacherId: user.id, classId, format: "csv", level: "xlsx", pseudo, range: r });
    const file = buildXlsx(classWorkbook(classExportData(ctx, r, pseudo)), `Lernstand ${ctx.className}`);
    const name = `${slug(ctx.className)}_lernstand_${r.from}_${r.to}.xlsx`;
    return c.body(new Uint8Array(file), 200, { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": attachment(name), "Cache-Control": "no-store" });
  });

  // Liste mit Codes (Name und Pseudonym je Kind; Aufbau: packages/kern/server/class-codes.ts)
  app.get("/classes/:id/codes.xlsx", (c) => {
    const { user, classId, ctx } = withClass(c);
    if (!secret) throw new HttpError(500, "Die Codes sind auf diesem Server nicht eingerichtet.");
    const today = localDate(new Date());
    logExport(db, { teacherId: user.id, classId, format: "csv", level: "codes", range: { from: today, to: today, preset: "frei" } });
    const file = classCodesXlsx(ctx.className, ctx.students, pseudonyms(secret, classId, classStudentIds(db, classId)));
    return c.body(new Uint8Array(file), 200, { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": attachment(`${slug(ctx.className)}_codes.xlsx`), "Cache-Control": "no-store" });
  });

  app.get("/classes/:id/students/:sid/export.csv", (c) => {
    const { user, classId, ctx } = withClass(c);
    const sid = c.req.param("sid");
    requireMember(db, classId, sid);
    const r = range(c);
    logExport(db, { teacherId: user.id, classId, studentId: sid, format: "csv", level: "student", range: r });
    const kid = ctx.students.find((s) => s.id === sid)!;
    const name = `${slug(ctx.className)}_${slug(kid.name)}_${r.from}_${r.to}.csv`;
    return c.body(studentCsv(db, ctx, sid, r), 200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": attachment(name), "Cache-Control": "no-store" });
  });

  // Seite eines Kindes als Druck (Browser-PDF): nur protokollieren, die Seite hat ihre Daten schon
  app.post("/classes/:id/students/:sid/export/print", (c) => {
    const { user, classId } = { user: teacher(c), classId: c.req.param("id") };
    requireClassAccess(db, classId, user, "view");
    requireMember(db, classId, c.req.param("sid"));
    logExport(db, { teacherId: user.id, classId, studentId: c.req.param("sid"), format: "pdf", level: "print", range: range(c) });
    return c.json({ ok: true as const });
  });

  app.get("/classes/:id/students/:sid/gespraech.pdf", async (c) => {
    const { user, classId, ctx } = withClass(c);
    const sid = c.req.param("sid");
    requireMember(db, classId, sid);
    const r = range(c);
    const options = parseTalkOptions(c.req.query(), DEFAULT_TALK_OPTIONS);
    logExport(db, { teacherId: user.id, classId, studentId: sid, format: "pdf", level: "gespraech", range: r });
    const { pdf, pages, shortened } = await renderTalkSheet(talkSheetData(ctx, sid, r, options, talkExample(makeTask)));
    const kid = ctx.students.find((s) => s.id === sid)!;
    return c.body(new Uint8Array(pdf), 200, {
      "Content-Type": "application/pdf",
      "Content-Disposition": attachment(`gespraechsbogen_${slug(kid.name)}_${r.to}.pdf`),
      "Cache-Control": "no-store",
      "X-Seiten": String(pages),
      ...(shortened ? { "X-Hinweis": "ohne-einzelne-uebungen" } : {}),
    });
  });

  // Vorschau des Gesprächsbogens als PNG (erste Seite, 2x-Auflösung): gleiche Daten und Rechte wie das PDF, aber kein
  // Export – nicht protokolliert, eigenes Limit. Zwischenspeicher nach Hash (Vorlage, Daten, Auflösung), ETag.
  app.get("/classes/:id/students/:sid/gespraech.png", async (c) => {
    const { user, classId, ctx } = withClass(c);
    const sid = c.req.param("sid");
    requireMember(db, classId, sid);
    const r = range(c);
    const options = parseTalkOptions(c.req.query(), DEFAULT_TALK_OPTIONS);
    const ppi = c.req.query("ppi") === "1x" ? 96 : 192;
    const data = talkSheetData(ctx, sid, r, options, talkExample(makeTask));
    const etag = `"${previewKey(data, ppi)}"`;
    const headers = { "Cache-Control": "private, no-cache", ETag: etag };
    if (c.req.header("if-none-match") === etag) return c.body(null, 304, headers);
    checkPreviewLimit(user.id);
    const preview = await talkSheetPreview(data, ppi);
    return c.body(new Uint8Array(preview.png), 200, {
      ...headers,
      "Content-Type": "image/png",
      "X-Seiten": String(preview.pages),
      "X-Cache": preview.cached ? "hit" : "miss",
      ...(preview.shortened ? { "X-Hinweis": "ohne-einzelne-uebungen" } : {}),
      "Access-Control-Expose-Headers": "X-Seiten, X-Hinweis, X-Cache, ETag",
    });
  });

  // --- Kinder --------------------------------------------------------------

  app.get("/me/progress", (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "student") throw new HttpError(403, "Diese Übersicht gibt es nur für Schüler:innen.");
    const zeitraum = c.req.query("zeitraum") === "4w" ? "4w" : "jahr";
    // je Kind im Zwischenspeicher (60 s); ungültig bei seiner nächsten Runde und bei jeder anderen Änderung (cache.ts)
    return cachedKidJson(c, db, user.id, () => {
      const ctx = kidCtx(db, catalog, builtinSheets, { id: user.id, name: user.name });
      return buildMyProgress(ctx, resolveRange({ zeitraum }, ctx.today), builtinSheets);
    });
  });

  /** Kapitel im Blick einer Klasse mit demselben Zeitraum wie /classes/:id/lernstand ohne Angabe; null ohne Aktivität */
  const klassenKapitel = (classId: string): Klassenkapitel | null => {
    const ctx = ctxOf(classId);
    const defs = classChapters(ctx, resolveRange({}, localDate(new Date())));
    const focus = chapterFocus(ctx, defs);
    if (!focus || focus.reason === "first") return null;
    const kapitel = defs.find((d) => d.key === focus.key)!;
    return { classId, grade: kapitel.grade, number: kapitel.number, title: kapitel.title, reason: focus.reason };
  };

  // Kindersicht der Lehrkraft („So sieht es ein Kind“): „Euer Kapitel“ für das Beispielkind dieser Klasse
  app.get("/classes/:id/klassenkapitel", (c) => {
    const { classId } = access(c);
    const kapitel = cached(db, "klassenkapitel", `${classId}|${localDate(new Date())}`, [classTag(classId)], () => klassenKapitel(classId), { max: 200 });
    return c.json({ kapitel: kapitel ? [kapitel] : [] });
  });

  // „Euer Kapitel gerade“: je Klasse des Kindes das Kapitel im Blick, wie es die Lehrkraft im Lernstand sieht
  app.get("/me/klassenkapitel", (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "student") throw new HttpError(403, "Diese Übersicht gibt es nur für Schüler:innen.");
    const classIds = all<{ class_id: string }>(db, "SELECT m.class_id FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND m.role = 'student' ORDER BY c.name", user.id);
    // je Klasse im Zwischenspeicher (alle Kinder der Klasse teilen ihn); ungültig bei jeder Änderung der Lehrkraft (cache.ts)
    const kapitel = classIds.flatMap(({ class_id: classId }) => cached(db, "klassenkapitel", `${classId}|${localDate(new Date())}`, [classTag(classId)], () => klassenKapitel(classId), { max: 200 }) ?? []);
    return c.json({ kapitel });
  });

  return app;
}

