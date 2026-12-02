// Freigaben „Zum Üben“ je Klasse und Übung (Tabelle class_releases, Schema 10) – ohne eigene Übungsseite.
// Die Kinder sehen sie unter „Zum Üben“ wie eine Übungsseite: eine Seite je Kapitel, gegliedert nach Abschnitten,
// je Übung eine Zeile. Die Seite ist virtuell (ID "frei:<Klasse>:<Jahrgang>:<Kapitel>") und wird aus den Freigaben gebaut.

import type { ClassSheet, PracticeSheet, SheetSection } from "../src/shared/api-types.ts";
import { readyBlock, type BlockCatalog, type CatalogBlock } from "./blocks.ts";
import { all, type Db } from "./db.ts";

const PREFIX = "frei:";

export const releaseSheetId = (classId: string, block: Pick<CatalogBlock, "grade" | "chapter">) => `${PREFIX}${classId}:${block.grade}:${block.chapter}`;

export function parseReleaseSheetId(id: string): { classId: string; grade: number; chapter: string } | null {
  if (!id.startsWith(PREFIX)) return null;
  const parts = id.slice(PREFIX.length).split(":");
  if (parts.length !== 3 || !parts[0] || !/^\d+$/.test(parts[1]) || !parts[2]) return null;
  return { classId: parts[0], grade: Number(parts[1]), chapter: parts[2] };
}

/** Freigegebene Übungen einer Klasse (nur fertige Blöcke) */
export function releasedBlockIds(db: Db, catalog: BlockCatalog, classId: string): string[] {
  return all<{ block_id: string }>(db, "SELECT block_id FROM class_releases WHERE class_id = ?", classId)
    .map((r) => r.block_id)
    .filter((id) => readyBlock(catalog, id));
}

const sectionName = (block: CatalogBlock) =>
  block.section ? `${block.section} ${block.sectionTitle}`.trim() : block.sectionTitle || "Streifzug";

/** Seite „Kapitel n: Titel“ aus den freigegebenen Blöcken eines Kapitels */
function buildSheet(id: string, blocks: CatalogBlock[], sharedAt: string): PracticeSheet {
  const sorted = [...blocks].sort((a, b) => a.order - b.order);
  const first = sorted[0];
  const sections: SheetSection[] = [];
  for (const block of sorted) {
    const title = sectionName(block);
    let section = sections.at(-1);
    if (!section || section.title !== title) {
      section = { title, items: [] };
      sections.push(section);
    }
    section.items.push({ text: block.title, blockIds: [block.id] });
  }
  return {
    id,
    slug: "",
    title: `Kapitel ${first.chapter}${first.chapterTitle ? ": " + first.chapterTitle : ""}`,
    subtitle: sorted.length === 1 ? "1 Übung" : `${sorted.length} Übungen`,
    sections,
    published: false,
    source: "teacher",
    updatedAt: sharedAt,
  };
}

interface StudentReleaseRow {
  class_id: string;
  class_name: string;
  block_id: string;
  created_at: string;
}

function studentRows(db: Db, studentId: string): StudentReleaseRow[] {
  return all<StudentReleaseRow>(
    db,
    `SELECT r.class_id, c.name AS class_name, r.block_id, r.created_at
     FROM class_releases r
     JOIN memberships m ON m.class_id = r.class_id AND m.user_id = ? AND m.role = 'student'
     JOIN classes c ON c.id = r.class_id`,
    studentId,
  );
}

/** Freigabe-Zeilen als Seiten je Kapitel (neueste Freigabe zuerst); Kind und Vorschau teilen die Umrechnung */
function sheetsFromRows(rows: readonly StudentReleaseRow[], catalog: BlockCatalog): ClassSheet[] {
  const groups = new Map<string, { classId: string; className: string; blocks: CatalogBlock[]; sharedAt: string }>();
  for (const row of rows) {
    const block = readyBlock(catalog, row.block_id);
    if (!block) continue;
    const id = releaseSheetId(row.class_id, block);
    const group = groups.get(id) ?? { classId: row.class_id, className: row.class_name, blocks: [], sharedAt: row.created_at };
    group.blocks.push(block);
    if (row.created_at > group.sharedAt) group.sharedAt = row.created_at;
    groups.set(id, group);
  }
  return [...groups].map(([id, group]) => ({
    sheet: buildSheet(id, group.blocks, group.sharedAt),
    classId: group.classId,
    className: group.className,
    sharedAt: group.sharedAt,
  }));
}

function classRows(db: Db, classId: string): StudentReleaseRow[] {
  return all<StudentReleaseRow>(
    db,
    `SELECT r.class_id, c.name AS class_name, r.block_id, r.created_at
     FROM class_releases r
     JOIN classes c ON c.id = r.class_id
     WHERE r.class_id = ?`,
    classId,
  );
}

/** Schüler:in: Freigaben ihrer Klassen als Seiten je Kapitel (neueste Freigabe zuerst) */
export function releaseSheetsForStudent(db: Db, catalog: BlockCatalog, studentId: string): ClassSheet[] {
  return sheetsFromRows(studentRows(db, studentId), catalog);
}

/** Lehrkraft (Kindersicht): Freigaben EINER Klasse als Seiten je Kapitel, ohne Kind und ohne Stand */
export function releaseSheetsForClass(db: Db, catalog: BlockCatalog, classId: string): ClassSheet[] {
  return sheetsFromRows(classRows(db, classId), catalog);
}

/** Schüler:in: eine Kapitel-Seite (undefined = nicht (mehr) freigegeben oder nicht ihre Klasse) */
export function releaseSheetForStudent(db: Db, catalog: BlockCatalog, studentId: string, sheetId: string): PracticeSheet | undefined {
  const parsed = parseReleaseSheetId(sheetId);
  if (!parsed) return undefined;
  return releaseSheetsForStudent(db, catalog, studentId).find((item) => item.sheet.id === sheetId)?.sheet;
}
