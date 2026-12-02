// Entwürfe: Routen und Liste, gemeinsam für alle Apps (Mathe und Physik über packages/luecken/server/entwurf.ts mit Prüfstand,
// Informatik direkt mit Übungen und Kursen). Tabelle, Regel und Katalogsperre: ./entwurf.ts und ../src/shared/entwurf.ts.
//
//   GET  /api/content/published            öffentlich: { chapters, blocks, courses, courseChapters } der Veröffentlichten
//   GET  /api/admin/content/drafts          wer Entwürfe sehen darf (canSee): Entwürfe, bei Apps mit Prüfung samt Prüfstand
//   POST /api/admin/content/publish         wer veröffentlichen darf (canPublish, Admins): { kind, id } sofort für alle (ohne Deploy)
//   POST /api/admin/content/unpublish       ebenso: wieder Entwurf
//
// Die App liefert, was im Code als Entwurf markiert ist (`targets`), wer sehen und veröffentlichen darf, optional den Prüfstand
// und was nach einer Änderung passieren soll (Katalog neu sperren, Zwischenspeicher leeren).
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "./errors.ts";
import { readPublished, readPublishedList, setPublishedState } from "./entwurf.ts";
import {
  chapterKey, ENTWURF_KINDS, isDraftChapter, isEntwurfKind,
  type EntwurfEintrag, type EntwurfKind, type EntwurfListe, type EntwurfResult, type Pruefstand, type PublishedList, type PublishedSet,
} from "../src/shared/entwurf.ts";

/** Ein im Code markierter Entwurf (eine Zeile der Liste, ohne Prüfstand) */
export interface DraftTarget extends Omit<EntwurfEintrag, "pruefstand" | "blocks"> {
  /** Übungen bzw. Level, die der Eintrag umfasst (ihre Zahl steht in der Liste; Prüfstand rechnet damit) */
  ids: ReadonlySet<string>;
}

export interface EntwurfRoutesDeps {
  db: Db;
  /** Alle Entwürfe aus dem Code (`published`: aktueller Stand der Tabelle) */
  targets(published: PublishedSet): Promise<DraftTarget[]> | DraftTarget[];
  /** Gibt es das Kapitel, die Übung, den Kurs …, auch ohne Entwurfsmarke? (404 statt 400) */
  exists(kind: EntwurfKind, id: string): Promise<boolean> | boolean;
  canSee(user: UserRow): boolean;
  canPublish(user: UserRow): boolean;
  /** Prüfstand je Eintrag (Apps mit Prüfung der Aufgaben; nur für Kapitel und Übungen gefragt) */
  pruefstaende?(idSets: ReadonlySet<string>[]): Pruefstand[];
  /** nach jeder Änderung: Katalog neu sperren, Zwischenspeicher leeren */
  afterChange?(): Promise<void> | void;
  /** Text, wenn jemand ohne Recht die Liste öffnet */
  notAllowed?: string;
}

const NOT_ADMIN = "Veröffentlichen und Zurückziehen dürfen nur Admins.";
const KIND_TEXT: Record<EntwurfKind, string> = { chapter: "Dieses Kapitel", block: "Diese Übung", course: "Diesen Kurs", courseChapter: "Dieses Kurskapitel" };

/** Liste der Entwürfe (für Berechtigte), bei Apps mit Prüfung samt Prüfstand */
export async function entwurfListeOf(deps: EntwurfRoutesDeps, user: UserRow): Promise<EntwurfListe> {
  if (!deps.canSee(user)) throw new HttpError(403, deps.notAllowed ?? "Entwürfe sehen nur Admins.");
  const rows = await deps.targets(readPublished(deps.db));
  // Prüfstand nur für Kapitel und Übungen der Bücher: Kurse und Kurskapitel kennt die Prüfung nicht (ihre Level sind keine Übungen)
  const book = rows.flatMap((row, index) => (row.kind === "chapter" || row.kind === "block" ? [index] : []));
  const computed = deps.pruefstaende?.(book.map((index) => rows[index].ids));
  const stands = new Map(computed ? book.map((index, i) => [index, computed[i]] as const) : []);
  const entries: EntwurfEintrag[] = rows.map(({ ids, ...row }, index) => ({ ...row, blocks: ids.size, ...(stands.has(index) ? { pruefstand: stands.get(index) } : {}) }));
  return { canPublish: deps.canPublish(user), entries };
}

/** Veröffentlichen (true) oder zurückziehen (false); nur wer veröffentlichen darf. Liefert die neue Liste der Veröffentlichten. */
export async function setPublishedOf(deps: EntwurfRoutesDeps, user: UserRow | null | undefined, kind: unknown, id: unknown, published: boolean): Promise<PublishedList> {
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (!deps.canPublish(user)) throw new HttpError(403, NOT_ADMIN);
  if (!isEntwurfKind(kind)) throw new HttpError(400, `kind muss ${ENTWURF_KINDS.map((k) => `"${k}"`).join(", ")} sein.`);
  if (typeof id !== "string" || !id || id.length > 200) throw new HttpError(400, "id fehlt.");
  const flagged = (await deps.targets(readPublished(deps.db))).some((target) => target.kind === kind && target.id === id);
  if (!flagged) {
    if (!(await deps.exists(kind, id))) throw new HttpError(404, `${KIND_TEXT[kind]} gibt es nicht.`);
    throw new HttpError(400, `${KIND_TEXT[kind]} ist im Code nicht als Entwurf markiert.`);
  }
  if (setPublishedState(deps.db, kind, id, published, user.id)) await deps.afterChange?.();
  return readPublishedList(deps.db);
}

/** /api/content/published: öffentlich, für alle */
export function publishedRoutesOf(db: Db) {
  const app = new Hono<AppEnv>();
  app.get("/published", (c) => c.json(readPublishedList(db), 200, { "Cache-Control": "no-cache" }));
  return app;
}

/** /api/admin/content: Liste (Berechtigte) und Veröffentlichen/Zurückziehen (Admins) */
export function adminRoutesOf(deps: EntwurfRoutesDeps) {
  const app = new Hono<AppEnv>();
  const user = (c: Context<AppEnv>): UserRow => {
    const u = c.get("user");
    if (!u) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return u;
  };
  app.get("/drafts", async (c) => c.json(await entwurfListeOf(deps, user(c))));
  const change = (published: boolean) => async (c: Context<AppEnv>) => {
    const u = user(c);
    const body = await readJson(c);
    const result: EntwurfResult = { ok: true, published: await setPublishedOf(deps, u, body.kind, body.id, published) };
    return c.json(result);
  };
  app.post("/publish", change(true));
  app.post("/unpublish", change(false));
  return app;
}

// ---------------------------------------------------------------------------
// Bücher (Kapitel und Übungen): Entwürfe aus dem Katalog der App

/** Was der Baustein von den Büchern einer App liest (`entwurf` steht in den Typen der App) */
export interface DraftBookSource {
  grade?: number;
  chapters: { id?: string; number: string; title: string; entwurf?: boolean; sections: { number?: string; title?: string; blocks: { id: string; title: string; entwurf?: boolean }[] }[] }[];
}

/** Entwürfe der Bücher; `hasTasks`: hat die Übung Aufgaben (zählt für die Zahl der Übungen und den Prüfstand)? */
export function bookDraftTargets(books: readonly DraftBookSource[], hasTasks: (blockId: string) => boolean, published: PublishedSet): DraftTarget[] {
  const rows: DraftTarget[] = [];
  for (const book of books) {
    for (const chapter of book.chapters) {
      const chapterDraft = isDraftChapter(chapter, published);
      const chapterIds = new Set<string>();
      for (const section of chapter.sections) for (const block of section.blocks) if (hasTasks(block.id)) chapterIds.add(block.id);
      const base = { grade: book.grade ?? null, chapter: chapter.number, chapterId: chapterKey(chapter), chapterTitle: chapter.title };
      if (chapter.entwurf === true) {
        rows.push({ kind: "chapter", id: chapterKey(chapter), title: `Kapitel ${chapter.number}: ${chapter.title}`, ...base, published: published.chapters.has(chapterKey(chapter)), inDraftChapter: false, ids: chapterIds });
      }
      for (const section of chapter.sections) for (const block of section.blocks) {
        if (block.entwurf !== true) continue;
        // Unterkapitel („1.13 Strichcodes und QR-Codes“), damit die Liste in der Verwaltung danach gliedern kann
        const sectionName = [section.number, section.title].filter(Boolean).join(" ");
        rows.push({ kind: "block", id: block.id, title: block.title, ...base, ...(sectionName ? { section: sectionName } : {}), published: published.blocks.has(block.id), inDraftChapter: chapterDraft, ids: new Set(hasTasks(block.id) ? [block.id] : []) });
      }
    }
  }
  return rows;
}

/** Gibt es dieses Kapitel bzw. diese Übung in den Büchern (mit oder ohne Marke)? Andere Arten: nein. */
export function bookTargetExists(books: readonly DraftBookSource[], kind: EntwurfKind, id: string): boolean {
  for (const book of books) for (const chapter of book.chapters) {
    if (kind === "chapter" && chapterKey(chapter) === id) return true;
    if (kind === "block" && chapter.sections.some((section) => section.blocks.some((block) => block.id === id))) return true;
  }
  return false;
}
