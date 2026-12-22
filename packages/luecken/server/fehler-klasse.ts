// Häufige Fehler einer Klasse (Lehrkraft): dieselben falschen Eingaben wie die Fehler-Auswertung der Admins (server/fehler.ts,
// Tabelle input_errors), aber nur von Kindern dieser Klasse, nach Kapitel/Abschnitt/Übung und Zeitraum gefiltert und mit
// Namen der Kinder. Gruppiert wird nach Übung, Stufe und Fehlerart (Kennung); Eingaben ohne Fehlerart (die App hat dazu keine
// eigene Rückmeldung) nach Übung, Stufe, Schritt, Lücke und Eingabe – diese nur, wenn mindestens zwei Kinder sie machten.
// Regel und Stichwort kommen aus den Fehlerarten der Runden (wie „Häufiger Fehler“ in Jetzt wichtig und auf der Kind-Seite).

import crypto from "node:crypto";
import type { ClassErrorGroup, ClassErrorList, ClassErrorScope, LsRange } from "@app/src/shared/lernstand.ts";
import type { Level } from "../src/content/types.ts";
import { all, type Db } from "@app/server/db.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { loadExample, syncInputErrors } from "./fehler.ts";
import { addDays, classChapters, roundsOf, startIso, teacherTag, type Ctx } from "@app/server/lernstand.ts";
import { inputText, taskShort } from "@app/server/mcp/tasktext.ts";
import type { LueckenLog as TaskLog } from "../src/shared/logs.ts";

/** Eingabe ohne Fehlerart erst ab so vielen Kindern zeigen */
const MIN_KIDS_UNCODED = 2;
const MAX_GROUPS = 40;
/** Fehlerart der Anmerkung „Richtig umgeformt – aber nicht zielführend“: kein Fehler */
const DETOUR_CODE = "umweg";

interface Row {
  block_id: string; level: Level; step_idx: number; gap_idx: number; input_key: string; code: string; caught: 0 | 1;
  user_id: string; n: number; last_at: string; ex: number;
}

/** Beispiel aus dem Generator (Aufgabe, falsche und richtige Eingabe) zu einer Fehlerart – server/lernstand.ts mistakeExample */
export type ClassErrorExample = (blockId: string, level: Level, code: string) => ClassErrorGroup["example"];

/** Kapitel → Abschnitt → Übung der Klasse (Auswahl in der Oberfläche) */
export function errorScope(ctx: Ctx): ClassErrorScope {
  return {
    chapters: classChapters(ctx, null).map((chapter) => ({
      key: chapter.key, number: chapter.number, title: chapter.title,
      sections: chapter.sections.map((section) => ({ key: section.key, number: section.number, title: section.title, blocks: section.blocks.map((b) => ({ id: b.id, title: b.title })) })),
    })),
  };
}

/** Übungen zu ?kapitel=&abschnitt=&uebung= (null = alle); „uebung“ auch als Liste „a,b“ (Warnzahl der Klassenkarte) */
export function errorBlockIds(ctx: Ctx, filter: { chapter?: string | null; section?: string | null; blockId?: string | null }): string[] | null {
  if (filter.blockId) return [...new Set(filter.blockId.split(",").map((id) => id.trim()).filter((id) => ctx.catalog.has(id)))];
  if (!filter.chapter && !filter.section) return null;
  const ids: string[] = [];
  for (const chapter of classChapters(ctx, null)) {
    if (filter.chapter && chapter.key !== filter.chapter) continue;
    for (const section of chapter.sections) {
      if (filter.section && section.key !== filter.section) continue;
      for (const b of section.blocks) ids.push(b.id);
    }
  }
  return ids;
}

/** only: nur diese Schüler:innen der Klasse (Hausaufgabe an einzelne; „Häufige Fehler in dieser Hausaufgabe“);
 *  assignmentId: nur Runden dieser Hausaufgabe (results.assignment_id). Damit zählen weder selbst gewählte Stufen noch
 *  Runden vom Verteiltag vor dem Verteilen zur Hausaufgabe. */
export function classErrors(ctx: Ctx, catalog: BlockCatalog, range: LsRange, blockIds: string[] | null, example?: ClassErrorExample, only?: readonly string[], assignmentId?: string): ClassErrorList {
  const db: Db = ctx.db;
  const pending = syncInputErrors(db);
  const kidList = only ? ctx.students.filter((s) => only.includes(s.id)) : ctx.students;
  const students = new Map(kidList.map((s) => [s.id, s.name]));
  const scope = errorScope(ctx);
  const out = (groups: ClassErrorGroup[], events: number, kids: number): ClassErrorList => ({
    range, groups, events, kidsWithErrors: kids, students: kidList.length, scope, ...(pending ? { pending: true } : {}),
  });
  if (!kidList.length || (blockIds && !blockIds.length)) return out([], 0, 0);

  const rows = all<Row>(
    db,
    `SELECT e.block_id, e.level, e.step_idx, e.gap_idx, e.input_key, e.code, e.caught, r.user_id,
            COUNT(*) AS n, MAX(e.at) AS last_at, MAX(e.rowid) AS ex
     FROM input_errors e JOIN results r ON r.id = e.result_id
     WHERE r.user_id IN (SELECT value FROM json_each(?))
       ${blockIds ? "AND e.block_id IN (SELECT value FROM json_each(?))" : ""}
       ${assignmentId ? "AND r.assignment_id = ?" : ""}
       AND e.at >= ? AND e.at < ?
     GROUP BY e.block_id, e.level, e.step_idx, e.gap_idx, e.input_key, e.code, e.caught, r.user_id`,
    JSON.stringify([...students.keys()]),
    ...(blockIds ? [JSON.stringify(blockIds)] : []),
    ...(assignmentId ? [assignmentId] : []),
    startIso(range.from), startIso(addDays(range.to, 1)),
  );

  // Regel und Stichwort je Übung und Fehlerart aus den Runden der Klasse
  const info = new Map<string, { tag: string; rule: string | null }>();
  for (const kid of kidList) {
    for (const round of roundsOf(ctx, kid.id, range)) {
      for (const m of round.mistakes) {
        const key = `${round.blockId ?? ""}|${m.code}`;
        const entry = info.get(key) ?? { tag: teacherTag(m.code, m.tag), rule: null };
        if (!entry.rule && m.rule) entry.rule = m.rule;
        info.set(key, entry);
        const any = info.get(`|${m.code}`);
        if (!any) info.set(`|${m.code}`, { tag: entry.tag, rule: entry.rule });
        else if (!any.rule && m.rule) any.rule = m.rule;
      }
    }
  }

  interface Acc { block: string; level: Level; code: string; caught: boolean; row: Row; count: number; kids: Map<string, number>; lastAt: string }
  const groups = new Map<string, Acc>();
  let events = 0;
  const kidsAll = new Set<string>();
  for (const row of rows) {
    // block_id stammt aus dem Protokoll vom Gerät: nur Übungen aus dem Katalog; „umweg“ ist kein Fehler
    if (!catalog.has(row.block_id) || row.code === DETOUR_CODE) continue;
    const key = row.code ? `${row.block_id}|${row.level}|c|${row.code}` : `${row.block_id}|${row.level}|u|${row.step_idx}|${row.gap_idx}|${row.input_key}`;
    const acc = groups.get(key) ?? { block: row.block_id, level: row.level, code: row.code, caught: row.caught === 1, row, count: 0, kids: new Map(), lastAt: "" };
    acc.count += row.n;
    acc.kids.set(row.user_id, (acc.kids.get(row.user_id) ?? 0) + row.n);
    if (row.last_at > acc.lastAt) acc.lastAt = row.last_at;
    if (row.ex > acc.row.ex) acc.row = row;
    groups.set(key, acc);
  }

  const shown = [...groups.entries()]
    .filter(([, acc]) => acc.code || acc.kids.size >= MIN_KIDS_UNCODED)
    .sort((a, b) => b[1].kids.size - a[1].kids.size || b[1].count - a[1].count || (a[1].lastAt < b[1].lastAt ? 1 : -1));
  for (const [, acc] of shown) { events += acc.count; for (const id of acc.kids.keys()) kidsAll.add(id); }

  const cache = new Map<number, TaskLog[] | null>();
  const list = shown.slice(0, MAX_GROUPS).map(([key, acc]): ClassErrorGroup => {
    const b = catalog.get(acc.block)!;
    const known = acc.code ? info.get(`${acc.block}|${acc.code}`) ?? info.get(`|${acc.code}`) : undefined;
    let tag = known?.tag ?? (acc.code ? teacherTag(acc.code, acc.code) : "");
    let ex: ClassErrorGroup["example"] = acc.code && example ? example(acc.block, acc.level, acc.code) : null;
    if (!acc.code || !ex || !known) {
      const real = loadExample(db, acc.row.ex, cache);
      const text = real ? inputText(real.gap, real.inputs[acc.row.gap_idx]) : null;
      if (!acc.code) tag = text ? `Eingabe ${text}` : "Eingabe ohne eigene Rückmeldung";
      // Runde mit sehr vielen Fehlerarten: die Kurzstatistik nennt nicht alle, das Stichwort steht dann in der nachgeholten Prüfung
      else if (!known && real?.verdict?.status === "error" && real.verdict.tag) tag = teacherTag(acc.code, real.verdict.tag);
      if (real && !ex) ex = { own: true, task: taskShort(real.task, 420).replace(/\s*\[\d+\]\s*/g, " … "), wrong: text, right: null };
    }
    return {
      id: crypto.createHash("sha1").update(key).digest("hex").slice(0, 16),
      blockId: acc.block, blockTitle: b.title, place: (b.section ? `${b.section} ${b.sectionTitle}` : `Kapitel ${b.chapter} ${b.sectionTitle}`).trim(),
      level: acc.level, code: acc.code || null, tag, rule: known?.rule ?? null, count: acc.count,
      kids: [...acc.kids].map(([id, count]) => ({ id, name: students.get(id) ?? "?", count })).sort((x, y) => x.name.localeCompare(y.name, "de")),
      lastAt: acc.lastAt, example: ex, caught: acc.caught,
    };
  });
  return out(list, events, kidsAll.size);
}
