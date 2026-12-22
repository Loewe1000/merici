// „Frei üben“ je Klasse (alle Fächer): Einstellung lesen und setzen, wirksame Regel für ein Kind, Sperre beim Speichern.
// Regel und Wortlaut: src/shared/frei-ueben.ts. Spalte classes.free_practice (class-free-practice-schema.ts).
// Rechte wie bei den Unterrichtstagen (owner/shared-edit, Admin). Zugewiesenes (Hausaufgaben, Pläne, Serien, „Zum Üben“)
// bleibt erreichbar: Die App reicht ihre Prüfung `assigned` (access.ts blockAssignedToStudent) herein.
import { Hono, type Context } from "hono";
import { requireClassAccess } from "@app/server/access.ts";
import type { AppEnv } from "@app/server/api.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { all, get, run } from "@app/server/db.ts";
import { HttpError, readJson } from "./errors.ts";
import {
  eigenesBuch, freiErlaubt, freiKapitelKey, freiRegelDerKlasse, freiZusammenfassung, knobelnFrei, normalizeFreiEinstellung, parseFreiEinstellung, vereinigeFreiRegeln, vereinigeKnobelKapitel,
  type FreiEinstellung, type FreiRegel,
} from "../src/shared/frei-ueben.ts";
import { bookGradeOf } from "../src/shared/grades.ts";
import { profil } from "../src/shared/profil.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { catalogOf, registerCatalog } from "./challenge/catalog-registry.ts";

/** Regel des Kindes für toApiUser (sessions.ts), mit dem eingetragenen Katalog; ohne Katalog null (alles frei) */
export function freiRegelFuerUser(db: Db, user: Pick<UserRow, "id" | "role">): FreiRegel | null {
  if (user.role !== "student") return null;
  const catalog = catalogOf(db) as unknown as FreiKatalog | undefined;
  return catalog ? freiRegelFuerKind(db, user.id, catalog) : null;
}

/** Knobeln und Spielen: freigeschaltete Kapitel des Kindes für toApiUser; Lehrkräfte null (alles) */
export function knobelFreiFuerUser(db: Db, user: Pick<UserRow, "id" | "role">): string[] | null {
  if (user.role !== "student") return null;
  return knobelKapitelFuerKind(db, user.id);
}

export function knobelKapitelFuerKind(db: Db, userId: string): string[] {
  const rows = all<{ free_practice: string | null }>(db, "SELECT c.free_practice FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND m.role = 'student' AND c.free_practice IS NOT NULL", userId);
  return vereinigeKnobelKapitel(rows.map((r) => parseFreiEinstellung(r.free_practice)));
}

export { ensureClassFreePracticeColumn } from "./class-free-practice-schema.ts";

/** was der Baustein vom Katalog der App braucht */
export interface FreiKatalogBlock { id: string; grade: number; chapter: string; chapterTitle: string; ready: boolean; /** Abschnitt „Knobeln und Spielen“ (Mathe) */ knobeln?: boolean }
export type FreiKatalog = ReadonlyMap<string, FreiKatalogBlock>;

/** Antwort GET/PUT /classes/:id/free-practice */
export interface FreiUebenInfo {
  einstellung: FreiEinstellung | null;
  /** wirksamer Jahrgang der Klasse (null = unbekannt, dann ist immer alles frei) */
  grade: number | null;
  /** Buchjahrgang der Klasse, falls es dieses Buch gibt (Kapitelwahl bei „fruehere“) */
  ownBook: number | null;
  /** Kapitel des eigenen Buchs mit fertigen Übungen, in Buchreihenfolge */
  kapitel: { key: string; number: string; title: string }[];
  /** ein Satz: was die Kinder sehen */
  zusammenfassung: string;
  /** Kapitel mit Abschnitt „Knobeln und Spielen“ (alle Bücher, eigenes Buch zuerst); leer in Apps ohne Knobeln */
  knobelKapitel: { key: string; book: number; number: string; title: string }[];
}

export const FREI_GESPERRT = "Diese Übung ist für deine Klasse gerade nicht zum freien Üben freigegeben.";

/** Jahrgänge der Bücher mit mindestens einer fertigen Übung */
export function freiBuecher(catalog: FreiKatalog): number[] {
  const grades = new Set<number>();
  for (const block of catalog.values()) if (block.ready) grades.add(bookGradeOf(block.grade) ?? block.grade);
  return [...grades].sort((a, b) => a - b);
}

/** Kapitel (mit fertigen Übungen) eines Buchs in Buchreihenfolge */
function kapitelDesBuchs(catalog: FreiKatalog, book: number): FreiUebenInfo["kapitel"] {
  const out = new Map<string, FreiUebenInfo["kapitel"][number]>();
  for (const block of catalog.values()) {
    if (!block.ready || (bookGradeOf(block.grade) ?? block.grade) !== book) continue;
    const key = freiKapitelKey(book, block.chapter);
    if (!out.has(key)) out.set(key, { key, number: block.chapter, title: block.chapterTitle });
  }
  return [...out.values()];
}

/** Kapitel mit fertigen Übungen in „Knobeln und Spielen“; eigenes Buch zuerst, dann nach Jahrgang */
function knobelKapitelDesKatalogs(catalog: FreiKatalog, ownBook: number | null): FreiUebenInfo["knobelKapitel"] {
  const out = new Map<string, FreiUebenInfo["knobelKapitel"][number]>();
  for (const block of catalog.values()) {
    if (!block.knobeln) continue;
    const book = bookGradeOf(block.grade) ?? block.grade;
    const key = freiKapitelKey(book, block.chapter);
    if (!out.has(key)) out.set(key, { key, book, number: block.chapter, title: block.chapterTitle });
  }
  const rang = (b: number) => (b === ownBook ? -1 : b);
  return [...out.values()].sort((a, b) => rang(a.book) - rang(b.book));
}

const kapitelName = (catalog: FreiKatalog) => (key: string) => {
  const [grade, ...rest] = key.split("-");
  const number = rest.join("-");
  const chapter = kapitelDesBuchs(catalog, Number(grade)).find((ch) => ch.key === key);
  return chapter?.title ? `Kapitel ${number} (${chapter.title})` : `Kapitel ${number}`;
};

interface ClassGradeRow { grade: number | null; grade_override: number | null; free_practice: string | null }

const classRow = (db: Db, classId: string) =>
  get<ClassGradeRow>(db, "SELECT grade, grade_override, free_practice FROM classes WHERE id = ?", classId);

/** Einstellung der Klasse (null = nicht eingestellt = alle Jahrgänge) */
export function freePracticeOf(db: Db, classId: string): FreiEinstellung | null {
  return parseFreiEinstellung(classRow(db, classId)?.free_practice);
}

/** Info für den Einstellungsdialog (ohne Rechteprüfung; die Route prüft) */
export function freePracticeInfo(db: Db, classId: string, catalog: FreiKatalog): FreiUebenInfo {
  const row = classRow(db, classId);
  if (!row) throw new HttpError(404, "Diese Klasse gibt es nicht.");
  const einstellung = parseFreiEinstellung(row.free_practice);
  const grade = row.grade_override ?? row.grade ?? null;
  const books = freiBuecher(catalog);
  const ownBook = eigenesBuch(grade, books);
  const regel = freiRegelDerKlasse(einstellung, grade, books);
  return {
    einstellung, grade, ownBook,
    knobelKapitel: knobelKapitelDesKatalogs(catalog, ownBook),
    kapitel: ownBook != null ? kapitelDesBuchs(catalog, ownBook) : [],
    zusammenfassung: grade == null && einstellung && einstellung.modus !== "alle"
      ? "Die Klasse hat keinen Jahrgang. Solange er fehlt, sehen die Kinder alle Jahrgänge."
      : freiZusammenfassung(regel, kapitelName(catalog)),
  };
}

/**
 * REST PUT /classes/:id/free-practice { modus, kapitel? } oder null (= zurück auf „alle“, nicht eingestellt).
 * Kapitel nur bei „fruehere“ und nur aus dem eigenen Buch (sonst 400).
 */
export function setFreePractice(db: Db, user: UserRow, classId: string, raw: unknown, catalog: FreiKatalog): FreiEinstellung | null {
  requireClassAccess(db, classId, user, "edit");
  // Knobeln-Freigaben bleiben erhalten, wenn die Anfrage sie nicht nennt (Dialog „Frei üben“ kennt sie nicht immer)
  const vorher = freePracticeOf(db, classId);
  if (raw === null) {
    if (vorher?.knobeln?.length) run(db, "UPDATE classes SET free_practice = ? WHERE id = ?", JSON.stringify({ modus: "alle", knobeln: vorher.knobeln }), classId);
    else run(db, "UPDATE classes SET free_practice = NULL WHERE id = ?", classId);
    return null;
  }
  if (typeof raw === "object" && !("knobeln" in (raw as object)) && vorher?.knobeln?.length) raw = { ...(raw as object), knobeln: vorher.knobeln };
  const value = normalizeFreiEinstellung(raw);
  if (!value) throw new HttpError(400, "Frei üben: „alle“, „bis-eigener“ oder „fruehere“ (mit einer Liste von Kapiteln).");
  if (value.modus === "fruehere" && value.kapitel?.length) {
    const info = freePracticeInfo(db, classId, catalog);
    const allowed = new Set(info.kapitel.map((ch) => ch.key));
    if (value.kapitel.some((key) => !allowed.has(key))) throw new HttpError(400, "Diese Kapitel gehören nicht zum Jahrgang der Klasse.");
  }
  run(db, "UPDATE classes SET free_practice = ? WHERE id = ?", JSON.stringify(value), classId);
  return value;
}

/** Knobeln und Spielen einer Klasse setzen (Liste der Kapitelschlüssel; nur Kapitel, die einen solchen Abschnitt haben) */
export function setKnobeln(db: Db, user: UserRow, classId: string, raw: unknown, catalog: FreiKatalog): string[] {
  requireClassAccess(db, classId, user, "edit");
  if (!Array.isArray(raw) || !raw.every((k) => typeof k === "string")) throw new HttpError(400, "Knobeln: kapitel als Liste von Schlüsseln wie „7-3“.");
  const erlaubt = new Set(knobelKapitelDesKatalogs(catalog, null).map((k) => k.key));
  const liste = [...new Set(raw as string[])].filter((k) => erlaubt.has(k)).sort();
  const vorher = freePracticeOf(db, classId) ?? { modus: "alle" as const };
  const next: FreiEinstellung = { ...vorher, knobeln: liste };
  if (!liste.length) delete next.knobeln;
  const leer = next.modus === "alle" && !next.knobeln;
  run(db, "UPDATE classes SET free_practice = ? WHERE id = ?", leer ? null : JSON.stringify(next), classId);
  return liste;
}

/** Wirksame Regel für ein Kind über alle seine Klassen (null = alles frei) */
export function freiRegelFuerKind(db: Db, userId: string, catalog: FreiKatalog): FreiRegel | null {
  const rows = all<ClassGradeRow>(db, "SELECT c.grade, c.grade_override, c.free_practice FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ? AND m.role = 'student' AND c.free_practice IS NOT NULL", userId);
  const set = rows.map((row) => ({ row, einstellung: parseFreiEinstellung(row.free_practice) })).filter((entry) => entry.einstellung);
  if (!set.length) return null;
  const books = freiBuecher(catalog);
  return vereinigeFreiRegeln(set.map(({ row, einstellung }) => freiRegelDerKlasse(einstellung, row.grade_override ?? row.grade ?? null, books)));
}

/**
 * Darf das Kind diese Übung frei üben? Lehrkräfte immer; Kinder, wenn die Regel sie erlaubt oder die Übung zugewiesen
 * bzw. freigegeben ist (`assigned`). Für POST /results (Block-Runde) und PUT /paused (block:…).
 */
export function freiDarf(db: Db, user: Pick<UserRow, "id" | "role">, block: FreiKatalogBlock, catalog: FreiKatalog, assigned: (db: Db, userId: string, blockId: string) => boolean): boolean {
  if (user.role !== "student") return true;
  if (block.knobeln && !profil.knobelnOffen && !knobelnFrei(knobelKapitelFuerKind(db, user.id), block.grade, block.chapter)) return assigned(db, user.id, block.id);
  const regel = freiRegelFuerKind(db, user.id, catalog);
  if (freiErlaubt(regel, block.grade, block.chapter)) return true;
  return assigned(db, user.id, block.id);
}

export interface FreiUebenDeps {
  db: Db;
  catalog: FreiKatalog;
  /** access.ts blockAssignedToStudent der App */
  assigned: (db: Db, userId: string, blockId: string) => boolean;
}

/** Routen: GET/PUT /classes/:id/free-practice (Lehrkraft), GET /free-practice/check/:blockId (Kind, vor dem Start einer Runde) */
export function freiUebenRoutes({ db, catalog, assigned }: FreiUebenDeps) {
  const app = new Hono<AppEnv>();
  // toApiUser (sessions.ts) liest die Regel des Kindes ohne eigenen Katalog: catalogOf(db)
  registerCatalog(db, catalog as unknown as BlockCatalog);
  const requireUser = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  const requireTeacher = (c: Context<AppEnv>): UserRow => {
    const user = requireUser(c);
    if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
    return user;
  };

  app.get("/classes/:id/free-practice", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id")!;
    requireClassAccess(db, classId, user, "view");
    return c.json(freePracticeInfo(db, classId, catalog));
  });

  app.put("/classes/:id/free-practice", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id")!;
    const body = await readJson(c);
    if (!("einstellung" in body)) throw new HttpError(400, "Frei üben: einstellung fehlt ({ modus, kapitel } oder null).");
    setFreePractice(db, user, classId, body.einstellung, catalog);
    return c.json(freePracticeInfo(db, classId, catalog));
  });

  // Knobeln und Spielen freischalten: { kapitel: ["7-3", …] } ersetzt die Liste der Klasse
  app.put("/classes/:id/knobeln", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id")!;
    const body = await readJson(c);
    setKnobeln(db, user, classId, body.kapitel, catalog);
    return c.json(freePracticeInfo(db, classId, catalog));
  });

  // Kind öffnet eine Übung direkt (Adresse, Lesezeichen): erlaubt, wenn frei oder zugewiesen
  app.get("/free-practice/check/:blockId", (c) => {
    const user = requireUser(c);
    const block = catalog.get(c.req.param("blockId")!);
    if (!block) return c.json({ erlaubt: true });
    return c.json({ erlaubt: freiDarf(db, user, block, catalog, assigned) });
  });

  return app;
}
